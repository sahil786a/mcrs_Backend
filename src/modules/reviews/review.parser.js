import { reviewFileSchema } from './review.schema.js';
import { ReviewValidationError } from './review.errors.js';
import { MAX_FILE_BYTES, MAX_CATEGORIES, MAX_REVIEWS_TOTAL } from './review.constants.js';

const BOM = 0xfeff;

function invalidJson(message) {
  return new ReviewValidationError({ code: 'INVALID_JSON', message, statusCode: 400 });
}

// Type check, size check (before any parsing), decode, strip a leading BOM.
function decodeInput(input) {
  let byteLength;
  if (Buffer.isBuffer(input)) {
    byteLength = input.length;
  } else if (typeof input === 'string') {
    byteLength = Buffer.byteLength(input, 'utf8');
  } else {
    throw invalidJson('Input must be a Buffer or a string.');
  }

  if (byteLength > MAX_FILE_BYTES) {
    throw new ReviewValidationError({
      code: 'FILE_TOO_LARGE',
      message: `File is larger than the ${MAX_FILE_BYTES} byte limit.`,
      statusCode: 413,
    });
  }

  const text = Buffer.isBuffer(input) ? input.toString('utf8') : input;
  return text.charCodeAt(0) === BOM ? text.slice(1) : text;
}

function parseJsonText(text) {
  if (text.trim() === '') {
    throw invalidJson('File is empty.');
  }
  try {
    return JSON.parse(text);
  } catch {
    throw invalidJson('File is not valid JSON.');
  }
}

function toDetails(zodError) {
  return zodError.issues.map((issue) => ({
    path: issue.path.map(String).join('.'),
    message: issue.message,
  }));
}

function normalizeKey(value) {
  return value.trim().toLowerCase();
}

// Limits and duplicate checks that the schema cannot express.
function findSemanticIssues(data) {
  const issues = [];

  if (data.categories.length > MAX_CATEGORIES) {
    issues.push({
      path: 'categories',
      message: `Too many categories: ${data.categories.length} (maximum ${MAX_CATEGORIES}).`,
    });
  }

  const seenCategories = new Map();
  let totalReviews = 0;

  data.categories.forEach((category, categoryIndex) => {
    const categoryKey = normalizeKey(category.category);
    if (seenCategories.has(categoryKey)) {
      issues.push({
        path: `categories.${categoryIndex}.category`,
        message: `Duplicate category "${category.category}" (first used at categories.${seenCategories.get(categoryKey)}).`,
      });
    } else {
      seenCategories.set(categoryKey, categoryIndex);
    }

    const seenTexts = new Map();
    category.reviews.forEach((review, reviewIndex) => {
      const textKey = normalizeKey(review.reviewText);
      if (seenTexts.has(textKey)) {
        issues.push({
          path: `categories.${categoryIndex}.reviews.${reviewIndex}.reviewText`,
          message: `Duplicate reviewText in category "${category.category}" (first used at reviews.${seenTexts.get(textKey)}).`,
        });
      } else {
        seenTexts.set(textKey, reviewIndex);
      }
    });

    totalReviews += category.reviews.length;
  });

  if (totalReviews > MAX_REVIEWS_TOTAL) {
    issues.push({
      path: 'categories',
      message: `Too many reviews: ${totalReviews} (maximum ${MAX_REVIEWS_TOTAL}).`,
    });
  }

  return issues;
}

function buildResult(data) {
  const parsedReviews = data.categories.flatMap((category) =>
    category.reviews.map((review) => ({
      category: category.category,
      reviewText: review.reviewText,
      status: review.status,
    }))
  );
  const onCount = parsedReviews.filter((review) => review.status === 'ON').length;

  return {
    parsedReviews,
    summary: {
      categoryCount: data.categories.length,
      reviewCount: parsedReviews.length,
      onCount,
      offCount: parsedReviews.length - onCount,
    },
  };
}

export function parseReviewJson(input) {
  const text = decodeInput(input);
  const raw = parseJsonText(text);

  const result = reviewFileSchema.safeParse(raw);
  if (!result.success) {
    throw new ReviewValidationError({
      code: 'INVALID_REVIEW_FILE',
      message: 'Review file failed validation.',
      statusCode: 400,
      details: toDetails(result.error),
    });
  }

  const issues = findSemanticIssues(result.data);
  if (issues.length > 0) {
    throw new ReviewValidationError({
      code: 'INVALID_REVIEW_FILE',
      message: 'Review file failed validation.',
      statusCode: 400,
      details: issues,
    });
  }

  return buildResult(result.data);
}