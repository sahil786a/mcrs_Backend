import mongoose from 'mongoose';
import { ReviewValidationError } from './review.errors.js';
import {
  MAX_COLLECTION_NAME_LENGTH,
  MAX_PUBLIC_REVIEWS_PER_CATEGORY,
  REVIEW_COLLECTION_PATTERN,
  REVIEW_STATUS,
} from './review.constants.js';

const REVIEW_KEYS = ['category', 'reviewText', 'status'];
const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

function createError(code, message, statusCode = 400) {
  return new ReviewValidationError({ code, message, statusCode });
}

function isValidReview(item) {
  return (
    item !== null &&
    typeof item === 'object' &&
    Object.keys(item).length === REVIEW_KEYS.length &&
    REVIEW_KEYS.every((key) => Object.hasOwn(item, key)) &&
    typeof item.category === 'string' &&
    item.category.trim() !== '' &&
    typeof item.reviewText === 'string' &&
    item.reviewText.trim() !== '' &&
    Object.values(REVIEW_STATUS).includes(item.status)
  );
}

export function getReviewRepository(reviewCollection) {
  if (
    typeof reviewCollection !== 'string' ||
    reviewCollection.length > MAX_COLLECTION_NAME_LENGTH ||
    !REVIEW_COLLECTION_PATTERN.test(reviewCollection)
  ) {
    throw createError('INVALID_REVIEW_COLLECTION', 'Invalid review collection', 500);
  }

  function getCollection() {
    if (mongoose.connection.readyState !== 1) {
      throw createError('DATABASE_UNAVAILABLE', 'Database is not connected', 503);
    }
    return mongoose.connection.db.collection(reviewCollection);
  }

  async function ensureIndexes() {
    const collection = getCollection();
    await collection.createIndex({ status: 1, category: 1 }, { name: 'status_category' });
    await collection.createIndex(
      { category: 1, reviewText: 1 },
      { name: 'category_reviewText_unique', unique: true }
    );
  }

  async function insertMany(parsedReviews) {
    const collection = getCollection();
    if (!Array.isArray(parsedReviews)) {
      throw new TypeError('parsedReviews must be an array');
    }
    // for...of also visits holes in sparse arrays, so they are rejected too.
    for (const item of parsedReviews) {
      if (!isValidReview(item)) {
        throw new TypeError('Each review must have only a valid category, reviewText and status');
      }
    }
    if (parsedReviews.length === 0) {
      return { insertedCount: 0 };
    }

    const now = new Date();
    const documents = parsedReviews.map(({ category, reviewText, status }) => ({
      category,
      reviewText,
      status,
      createdAt: now,
      updatedAt: now,
    }));
    const { insertedCount } = await collection.insertMany(documents);
    return { insertedCount };
  }

  async function listCategories() {
    const rows = await getCollection()
      .aggregate([
        {
          $group: {
            _id: '$category',
            onCount: { $sum: { $cond: [{ $eq: ['$status', REVIEW_STATUS.ON] }, 1, 0] } },
            offCount: { $sum: { $cond: [{ $eq: ['$status', REVIEW_STATUS.OFF] }, 1, 0] } },
            total: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ])
      .toArray();

    return rows.map(({ _id, onCount, offCount, total }) => ({
      category: _id,
      onCount,
      offCount,
      total,
    }));
  }

  async function findOnByCategory(category, limit = MAX_PUBLIC_REVIEWS_PER_CATEGORY) {
    const collection = getCollection();
    if (typeof category !== 'string' || category.trim() === '') {
      throw createError('INVALID_CATEGORY', 'Invalid category');
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PUBLIC_REVIEWS_PER_CATEGORY) {
      throw createError('INVALID_LIMIT', 'Invalid limit');
    }

    const documents = await collection
      .aggregate([
        { $match: { status: REVIEW_STATUS.ON, category: category.trim() } },
        { $sample: { size: limit } },
        { $project: { category: 1, reviewText: 1 } },
      ])
      .toArray();

    return documents.map((doc) => ({
      id: String(doc._id),
      category: doc.category,
      reviewText: doc.reviewText,
    }));
  }

  async function consumeOne(reviewId) {
    const collection = getCollection();
    if (typeof reviewId !== 'string' || !OBJECT_ID_PATTERN.test(reviewId)) {
      throw createError('INVALID_REVIEW_ID', 'Invalid review id');
    }

    const now = new Date();
    // One atomic operation: only one caller can match the review while it is ON.
    const doc = await collection.findOneAndUpdate(
      { _id: new mongoose.Types.ObjectId(reviewId), status: REVIEW_STATUS.ON },
      { $set: { status: REVIEW_STATUS.OFF, consumedAt: now, updatedAt: now } },
      { returnDocument: 'after' }
    );

    return doc && { id: String(doc._id), category: doc.category, reviewText: doc.reviewText };
  }

  async function resetOffToOn() {
    const { modifiedCount } = await getCollection().updateMany(
      { status: REVIEW_STATUS.OFF },
      {
        $set: { status: REVIEW_STATUS.ON, updatedAt: new Date() },
        $unset: { consumedAt: '' },
      }
    );
    return { modifiedCount };
  }

  async function countByStatus() {
    const rows = await getCollection()
      .aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }])
      .toArray();
    const counts = Object.fromEntries(rows.map((row) => [row._id, row.count]));
    const on = counts[REVIEW_STATUS.ON] ?? 0;
    const off = counts[REVIEW_STATUS.OFF] ?? 0;
    return { on, off, total: on + off };
  }

  return Object.freeze({
    ensureIndexes,
    insertMany,
    listCategories,
    findOnByCategory,
    consumeOne,
    resetOffToOn,
    countByStatus,
  });
}