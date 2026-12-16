import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../../src/config/database.js';
import { getReviewRepository } from '../../src/modules/reviews/review.repository.js';
import { ReviewValidationError } from '../../src/modules/reviews/review.errors.js';
import { REVIEW_COLLECTION_PATTERN } from '../../src/modules/reviews/review.constants.js';

const COLLECTION = 'repo-test-reviews';
const OTHER = 'repo-other-test-reviews';

const sample = () => [
  { category: 'Food', reviewText: 'Amazing food 😊', status: 'ON' },
  { category: 'Food', reviewText: 'Loved the food ❤️', status: 'OFF' },
  { category: 'Food', reviewText: 'Great taste', status: 'ON' },
  { category: 'Service', reviewText: 'Very friendly staff 😊', status: 'ON' },
];
const good = { category: 'Food', reviewText: 'ok', status: 'ON' };
const makeOn = (n, category = 'Bulk') =>
  Array.from({ length: n }, (_, i) => ({ category, reviewText: `Review ${i}`, status: 'ON' }));

const raw = (name = COLLECTION) => mongoose.connection.db.collection(name);
const repo = () => getReviewRepository(COLLECTION);
const other = () => getReviewRepository(OTHER);

const expectCode = async (promise, code, statusCode) => {
  let error;
  try {
    await promise;
  } catch (e) {
    error = e;
  }
  expect(error).toBeInstanceOf(ReviewValidationError);
  expect(error.code).toBe(code);
  expect(error.statusCode).toBe(statusCode);
};

describe('getReviewRepository - collection name and boundaries', () => {
  test.each([
    ['admins'],
    ['clients'],
    ['reviews'],
    ['-reviews'],
    ['Hotel-reviews'],
    ['a/b-reviews'],
    ['$x-reviews'],
    ['a.b-reviews'],
    [''],
    [null],
    [undefined],
    [{ $ne: null }],
    ['a'.repeat(95) + '-reviews'],
  ])('rejects invalid collection name %p', (name) => {
    let error;
    try {
      getReviewRepository(name);
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(ReviewValidationError);
    expect(error.code).toBe('INVALID_REVIEW_COLLECTION');
    expect(error.statusCode).toBe(500);
  });

  test.each([['hotel-shikha-reviews'], ['hotel-shikha-2-reviews']])(
    'accepts %p and exposes the repository methods',
    (name) => {
      expect(REVIEW_COLLECTION_PATTERN.test(name)).toBe(true);
      const r = getReviewRepository(name);
      [
        'ensureIndexes',
        'insertMany',
        'listCategories',
        'findOnByCategory',
        'consumeOne',
        'resetOffToOn',
        'countByStatus',
      ].forEach((method) => expect(typeof r[method]).toBe('function'));
    }
  );

  test('methods reject with DATABASE_UNAVAILABLE (503) when mongoose is not connected', async () => {
    await expectCode(repo().countByStatus(), 'DATABASE_UNAVAILABLE', 503);
  });

  test('repository does not import the Client model, other modules or fs', () => {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const src = fs.readFileSync(
      path.join(here, '../../src/modules/reviews/review.repository.js'),
      'utf8'
    );
    expect(src).not.toMatch(/client\.model|modules\/clients|models\//);
    expect(src).not.toMatch(/from\s+['"](node:)?fs/);
  });
});

describe('review repository (test database)', () => {
  beforeAll(async () => {
    await connectDB();
    expect(mongoose.connection.name.endsWith('_test')).toBe(true);
  });

  afterAll(async () => {
    await raw().drop().catch(() => {});
    await raw(OTHER).drop().catch(() => {});
    await disconnectDB();
  });

  beforeEach(async () => {
    await raw().deleteMany({});
    await raw(OTHER).deleteMany({});
  });

  describe('insertMany', () => {
    test('inserts all reviews and adds timestamps', async () => {
      await expect(repo().insertMany(sample())).resolves.toEqual({ insertedCount: 4 });
      const docs = await raw().find({}).toArray();
      expect(docs).toHaveLength(4);
      docs.forEach((d) => {
        expect(Object.keys(d).sort()).toEqual([
          '_id',
          'category',
          'createdAt',
          'reviewText',
          'status',
          'updatedAt',
        ]);
        expect(d.createdAt).toBeInstanceOf(Date);
        expect(d.updatedAt).toBeInstanceOf(Date);
      });
    });

    test('preserves ON/OFF status exactly as given', async () => {
      await repo().insertMany(sample());
      const docs = await raw().find({}).toArray();
      const byText = Object.fromEntries(docs.map((d) => [d.reviewText, d.status]));
      expect(byText).toEqual({
        'Amazing food 😊': 'ON',
        'Loved the food ❤️': 'OFF',
        'Great taste': 'ON',
        'Very friendly staff 😊': 'ON',
      });
    });

    test('an empty array inserts nothing', async () => {
      await expect(repo().insertMany([])).resolves.toEqual({ insertedCount: 0 });
      expect(await raw().countDocuments()).toBe(0);
    });

    test.each([[null], ['x'], [{}]])('rejects non-array input %p with TypeError', async (input) => {
      await expect(repo().insertMany(input)).rejects.toThrow(TypeError);
    });

    test.each([
      [[good, { category: 'Food', reviewText: 'x', status: 'on' }]],
      [[good, { category: 'Food', status: 'ON' }]],
      [[good, { category: 'Food', reviewText: 'x', status: 'ON', _id: 'inject' }]],
    ])('rejects an invalid item with TypeError and inserts nothing: %j', async (items) => {
      await expect(repo().insertMany(items)).rejects.toThrow(TypeError);
      expect(await raw().countDocuments()).toBe(0);
    });

    test('does not mutate its input', async () => {
      const input = sample();
      const copy = JSON.parse(JSON.stringify(input));
      await repo().insertMany(input);
      expect(input).toEqual(copy);
    });
  });

  describe('ensureIndexes', () => {
    test('creates the status/category index and the unique pair index, idempotently', async () => {
      await repo().ensureIndexes();
      await repo().ensureIndexes();
      const indexes = await raw().indexes();
      const byName = Object.fromEntries(indexes.map((i) => [i.name, i]));
      expect(byName.status_category.key).toEqual({ status: 1, category: 1 });
      expect(byName.category_reviewText_unique.key).toEqual({ category: 1, reviewText: 1 });
      expect(byName.category_reviewText_unique.unique).toBe(true);
    });

    test('the unique index rejects a duplicate category + reviewText pair', async () => {
      await repo().ensureIndexes();
      await repo().insertMany([{ category: 'Food', reviewText: 'Nice', status: 'ON' }]);
      await expect(
        repo().insertMany([{ category: 'Food', reviewText: 'Nice', status: 'OFF' }])
      ).rejects.toMatchObject({ code: 11000 });
    });
  });

  describe('listCategories', () => {
    test('returns per-category ON/OFF counts sorted by category', async () => {
      await repo().insertMany(sample());
      await expect(repo().listCategories()).resolves.toEqual([
        { category: 'Food', onCount: 2, offCount: 1, total: 3 },
        { category: 'Service', onCount: 1, offCount: 0, total: 1 },
      ]);
    });

    test('returns an empty array for an empty collection', async () => {
      await expect(repo().listCategories()).resolves.toEqual([]);
    });

    test('only reads its own collection', async () => {
      await repo().insertMany(sample());
      await other().insertMany([{ category: 'Rooms', reviewText: 'Clean rooms', status: 'ON' }]);
      const names = (await repo().listCategories()).map((c) => c.category);
      expect(names).toEqual(['Food', 'Service']);
    });
  });

  describe('findOnByCategory', () => {
    test('returns only ON reviews of the requested category', async () => {
      await repo().insertMany(sample());
      const result = await repo().findOnByCategory('Food');
      expect(result.map((r) => r.reviewText).sort()).toEqual(
        ['Amazing food 😊', 'Great taste'].sort()
      );
    });

    test('returns only id, category and reviewText', async () => {
      await repo().insertMany(sample());
      const [first] = await repo().findOnByCategory('Service');
      expect(Object.keys(first).sort()).toEqual(['category', 'id', 'reviewText']);
      expect(typeof first.id).toBe('string');
      expect(first.id).toMatch(/^[0-9a-f]{24}$/);
    });

    test('default limit is 10', async () => {
      await repo().insertMany(makeOn(25));
      expect(await repo().findOnByCategory('Bulk')).toHaveLength(10);
    });

    test('honours a custom limit', async () => {
      await repo().insertMany(makeOn(25));
      expect(await repo().findOnByCategory('Bulk', 3)).toHaveLength(3);
    });

    test.each([[0], [11], [-1], [1.5], ['5'], [null]])(
      'rejects invalid limit %p',
      async (limit) => {
        await expectCode(repo().findOnByCategory('Food', limit), 'INVALID_LIMIT', 400);
      }
    );

    test('returns an empty array for an unknown category', async () => {
      await repo().insertMany(sample());
      await expect(repo().findOnByCategory('Rooms')).resolves.toEqual([]);
    });

    test.each([[{ $ne: null }], [null], [undefined], [''], ['   ']])(
      'rejects invalid category %p',
      async (category) => {
        await expectCode(repo().findOnByCategory(category), 'INVALID_CATEGORY', 400);
      }
    );

    test('category matching is exact and case-sensitive', async () => {
      await repo().insertMany(sample());
      await expect(repo().findOnByCategory('food')).resolves.toEqual([]);
    });

    test('the returned subset is random', async () => {
      await repo().insertMany(makeOn(25));
      const seen = new Set();
      for (let i = 0; i < 20; i += 1) {
        (await repo().findOnByCategory('Bulk')).forEach((r) => seen.add(r.id));
      }
      expect(seen.size).toBeGreaterThan(10);
    });

    test('is read-only', async () => {
      await repo().insertMany(sample());
      await repo().findOnByCategory('Food');
      await expect(repo().countByStatus()).resolves.toEqual({ on: 3, off: 1, total: 4 });
    });
  });

  describe('consumeOne', () => {
    test('consumes an ON review and marks it OFF with consumedAt', async () => {
      await repo().insertMany([{ category: 'Food', reviewText: 'Nice', status: 'ON' }]);
      const [{ _id }] = await raw().find({}).toArray();
      const result = await repo().consumeOne(String(_id));
      expect(result).toEqual({ id: String(_id), category: 'Food', reviewText: 'Nice' });
      const doc = await raw().findOne({ _id });
      expect(doc.status).toBe('OFF');
      expect(doc.consumedAt).toBeInstanceOf(Date);
      expect(doc.updatedAt).toBeInstanceOf(Date);
    });

    test('a second consume of the same review returns null', async () => {
      await repo().insertMany([{ category: 'Food', reviewText: 'Nice', status: 'ON' }]);
      const [{ _id }] = await raw().find({}).toArray();
      await repo().consumeOne(String(_id));
      await expect(repo().consumeOne(String(_id))).resolves.toBeNull();
    });

    test('an OFF review returns null and stays unchanged', async () => {
      await repo().insertMany([{ category: 'Food', reviewText: 'Old', status: 'OFF' }]);
      const [before] = await raw().find({}).toArray();
      await expect(repo().consumeOne(String(before._id))).resolves.toBeNull();
      const after = await raw().findOne({ _id: before._id });
      expect(after).toEqual(before);
      expect(after.consumedAt).toBeUndefined();
    });

    test('an unknown but valid id returns null', async () => {
      await expect(repo().consumeOne('0'.repeat(24))).resolves.toBeNull();
    });

    test.each([['abc'], [''], [null], [undefined], [{ $ne: null }], [123]])(
      'rejects invalid review id %p',
      async (id) => {
        await expectCode(repo().consumeOne(id), 'INVALID_REVIEW_ID', 400);
      }
    );

    test('a consumed review is no longer returned by findOnByCategory', async () => {
      await repo().insertMany([
        { category: 'Food', reviewText: 'One', status: 'ON' },
        { category: 'Food', reviewText: 'Two', status: 'ON' },
      ]);
      const [first] = await repo().findOnByCategory('Food', 1);
      await repo().consumeOne(first.id);
      const remaining = await repo().findOnByCategory('Food');
      expect(remaining).toHaveLength(1);
      expect(remaining[0].id).not.toBe(first.id);
    });

    test('only the targeted review changes', async () => {
      await repo().insertMany(sample());
      const target = await raw().findOne({ reviewText: 'Great taste' });
      await repo().consumeOne(String(target._id));
      await expect(repo().countByStatus()).resolves.toEqual({ on: 2, off: 2, total: 4 });
    });

    test('50 concurrent attempts consume the same review exactly once', async () => {
      await repo().insertMany([{ category: 'Food', reviewText: 'Only one', status: 'ON' }]);
      const [{ _id }] = await raw().find({}).toArray();
      const id = String(_id);
      const results = await Promise.all(
        Array.from({ length: 50 }, () => getReviewRepository(COLLECTION).consumeOne(id))
      );
      expect(results.filter((r) => r !== null)).toHaveLength(1);
      expect(results.filter((r) => r === null)).toHaveLength(49);
      expect((await raw().findOne({ _id })).status).toBe('OFF');
      await expect(repo().countByStatus()).resolves.toEqual({ on: 0, off: 1, total: 1 });
    });

    test('90 concurrent attempts over 30 reviews succeed exactly 30 times', async () => {
      await repo().insertMany(makeOn(30));
      const ids = (await raw().find({}).toArray()).map((d) => String(d._id));
      const attempts = [...ids, ...ids, ...ids];
      const results = await Promise.all(
        attempts.map((id) => getReviewRepository(COLLECTION).consumeOne(id))
      );
      const wins = results.filter((r) => r !== null);
      expect(wins).toHaveLength(30);
      expect(new Set(wins.map((r) => r.id)).size).toBe(30);
      expect(results.filter((r) => r === null)).toHaveLength(60);
      await expect(repo().countByStatus()).resolves.toEqual({ on: 0, off: 30, total: 30 });
    });
  });

  describe('resetOffToOn', () => {
    test('turns only OFF reviews ON', async () => {
      await repo().insertMany(sample());
      await expect(repo().resetOffToOn()).resolves.toEqual({ modifiedCount: 1 });
      await expect(repo().countByStatus()).resolves.toEqual({ on: 4, off: 0, total: 4 });
    });

    test('leaves already-ON reviews completely unchanged', async () => {
      await repo().insertMany(sample());
      const before = await raw().find({ status: 'ON' }).toArray();
      await repo().resetOffToOn();
      for (const doc of before) {
        const after = await raw().findOne({ _id: doc._id });
        expect(after).toEqual(doc);
      }
    });

    test('never deletes reviews', async () => {
      await repo().insertMany(sample());
      await repo().resetOffToOn();
      expect(await raw().countDocuments()).toBe(4);
    });

    test('clears consumedAt on reviews that were consumed', async () => {
      await repo().insertMany([{ category: 'Food', reviewText: 'Nice', status: 'ON' }]);
      const [{ _id }] = await raw().find({}).toArray();
      await repo().consumeOne(String(_id));
      await repo().resetOffToOn();
      const doc = await raw().findOne({ _id });
      expect(doc.status).toBe('ON');
      expect(doc).not.toHaveProperty('consumedAt');
    });

    test('an empty collection modifies nothing', async () => {
      await expect(repo().resetOffToOn()).resolves.toEqual({ modifiedCount: 0 });
    });

    test('a second reset modifies nothing', async () => {
      await repo().insertMany(sample());
      await repo().resetOffToOn();
      await expect(repo().resetOffToOn()).resolves.toEqual({ modifiedCount: 0 });
    });

    test('does not touch another collection', async () => {
      await repo().insertMany(sample());
      await other().insertMany([{ category: 'Rooms', reviewText: 'Old room', status: 'OFF' }]);
      await repo().resetOffToOn();
      await expect(other().countByStatus()).resolves.toEqual({ on: 0, off: 1, total: 1 });
    });
  });

  describe('countByStatus', () => {
    test('returns ON, OFF and total counts', async () => {
      await repo().insertMany(sample());
      await expect(repo().countByStatus()).resolves.toEqual({ on: 3, off: 1, total: 4 });
    });

    test('returns zeros for an empty collection', async () => {
      await expect(repo().countByStatus()).resolves.toEqual({ on: 0, off: 0, total: 0 });
    });
  });
});