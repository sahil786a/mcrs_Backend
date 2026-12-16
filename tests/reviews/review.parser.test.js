import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseReviewJson } from '../../src/modules/reviews/review.parser.js';
import { ReviewValidationError } from '../../src/modules/reviews/review.errors.js';
import {
  MAX_FILE_BYTES,
  MAX_CATEGORIES,
  MAX_REVIEWS_TOTAL,
  MAX_REVIEW_TEXT_LENGTH,
  MAX_CATEGORY_LENGTH,
} from '../../src/modules/reviews/review.constants.js';

const valid = () => ({
  categories: [
    {
      category: 'Food',
      reviews: [
        { reviewText: 'Amazing food 😊', status: 'ON' },
        { reviewText: 'Loved the food ❤️', status: 'OFF' },
      ],
    },
    { category: 'Service', reviews: [{ reviewText: 'Very friendly staff 😊', status: 'ON' }] },
  ],
});
const toBuf = (obj) => Buffer.from(JSON.stringify(obj), 'utf8');
const oneReview = (review) => ({ categories: [{ category: 'Food', reviews: [review] }] });

const fail = (input, code = 'INVALID_REVIEW_FILE', statusCode = 400) => {
  let error;
  try {
    parseReviewJson(input);
  } catch (e) {
    error = e;
  }
  expect(error).toBeInstanceOf(ReviewValidationError);
  expect(error.code).toBe(code);
  expect(error.statusCode).toBe(statusCode);
  expect(error.isOperational).toBe(true);
  return error;
};

describe('parseReviewJson - valid input', () => {
  test('parses a valid file into a flat list and a summary', () => {
    const result = parseReviewJson(toBuf(valid()));
    expect(result.parsedReviews).toEqual([
      { category: 'Food', reviewText: 'Amazing food 😊', status: 'ON' },
      { category: 'Food', reviewText: 'Loved the food ❤️', status: 'OFF' },
      { category: 'Service', reviewText: 'Very friendly staff 😊', status: 'ON' },
    ]);
    expect(result.summary).toEqual({ categoryCount: 2, reviewCount: 3, onCount: 2, offCount: 1 });
  });

  test('accepts a string as well as a Buffer', () => {
    expect(parseReviewJson(JSON.stringify(valid()))).toEqual(parseReviewJson(toBuf(valid())));
  });

  test('preserves ON/OFF status exactly as imported', () => {
    const { parsedReviews } = parseReviewJson(toBuf(valid()));
    expect(parsedReviews.map((r) => r.status)).toEqual(['ON', 'OFF', 'ON']);
  });

  test('trims category and reviewText', () => {
    const { parsedReviews } = parseReviewJson(
      toBuf(oneReview({ reviewText: '  Great  ', status: 'ON' }).categories
        ? { categories: [{ category: '  Food  ', reviews: [{ reviewText: '  Great  ', status: 'ON' }] }] }
        : {})
    );
    expect(parsedReviews[0]).toEqual({ category: 'Food', reviewText: 'Great', status: 'ON' });
  });

  test('preserves emoji characters', () => {
    const { parsedReviews } = parseReviewJson(toBuf(valid()));
    expect(parsedReviews[0].reviewText).toBe('Amazing food 😊');
    expect(parsedReviews[1].reviewText).toBe('Loved the food ❤️');
  });

  test('strips a UTF-8 BOM (string and Buffer)', () => {
    const bomString = '\uFEFF' + JSON.stringify(valid());
    const bomBuffer = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), toBuf(valid())]);
    expect(parseReviewJson(bomString).summary.reviewCount).toBe(3);
    expect(parseReviewJson(bomBuffer).summary.reviewCount).toBe(3);
  });

  test('allows the same reviewText in different categories', () => {
    const data = {
      categories: [
        { category: 'Food', reviews: [{ reviewText: 'Great place', status: 'ON' }] },
        { category: 'Service', reviews: [{ reviewText: 'Great place', status: 'ON' }] },
      ],
    };
    expect(parseReviewJson(toBuf(data)).parsedReviews).toHaveLength(2);
  });

  test('returns only category, reviewText and status keys', () => {
    const { parsedReviews } = parseReviewJson(toBuf(valid()));
    parsedReviews.forEach((r) => expect(Object.keys(r).sort()).toEqual(['category', 'reviewText', 'status']));
  });

  test('accepts reviewText of exactly the maximum length', () => {
    const text = 'a'.repeat(MAX_REVIEW_TEXT_LENGTH);
    const { parsedReviews } = parseReviewJson(toBuf(oneReview({ reviewText: text, status: 'ON' })));
    expect(parsedReviews[0].reviewText).toHaveLength(MAX_REVIEW_TEXT_LENGTH);
  });
});

describe('parseReviewJson - invalid input and file', () => {
  test('rejects malformed JSON', () => {
    fail('{ not valid json', 'INVALID_JSON');
  });

  test('rejects an empty buffer', () => {
    fail(Buffer.alloc(0), 'INVALID_JSON');
  });

  test.each([[null], [undefined], [123], [{}]])('rejects non string/Buffer input: %p', (input) => {
    fail(input, 'INVALID_JSON');
  });

  test('rejects a file larger than MAX_FILE_BYTES with 413', () => {
    fail(Buffer.alloc(MAX_FILE_BYTES + 1, 'a'), 'FILE_TOO_LARGE', 413);
  });
});

describe('parseReviewJson - schema rules', () => {
  test('rejects a top-level array', () => {
    fail(toBuf([valid()]));
  });

  test('rejects a missing categories key', () => {
    fail(toBuf({}));
  });

  test('rejects an empty categories array', () => {
    fail(toBuf({ categories: [] }));
  });

  test('rejects a category with no reviews', () => {
    fail(toBuf({ categories: [{ category: 'Food', reviews: [] }] }));
  });

  test.each([['on'], ['MAYBE'], [''], [true], [null]])('rejects invalid status: %p', (status) => {
    fail(toBuf(oneReview({ reviewText: 'Nice', status })));
  });

  test('rejects a missing status', () => {
    fail(toBuf(oneReview({ reviewText: 'Nice' })));
  });

  test('rejects a non-string reviewText', () => {
    fail(toBuf(oneReview({ reviewText: 123, status: 'ON' })));
  });

  test('rejects whitespace-only reviewText', () => {
    fail(toBuf(oneReview({ reviewText: '   ', status: 'ON' })));
  });

  test('rejects reviewText longer than the maximum', () => {
    fail(toBuf(oneReview({ reviewText: 'a'.repeat(MAX_REVIEW_TEXT_LENGTH + 1), status: 'ON' })));
  });

  test('rejects an empty category name', () => {
    fail(toBuf({ categories: [{ category: '   ', reviews: [{ reviewText: 'Nice', status: 'ON' }] }] }));
  });

  test('rejects a category name longer than the maximum', () => {
    const category = 'a'.repeat(MAX_CATEGORY_LENGTH + 1);
    fail(toBuf({ categories: [{ category, reviews: [{ reviewText: 'Nice', status: 'ON' }] }] }));
  });

  test('rejects unknown keys inside a review', () => {
    fail(toBuf(oneReview({ reviewText: 'Nice', status: 'ON', _id: 'injected' })));
  });

  test('rejects unknown top-level keys', () => {
    fail(toBuf({ ...valid(), extra: true }));
  });
});

describe('parseReviewJson - uniqueness and limits', () => {
  test('rejects duplicate category names', () => {
    const r = [{ reviewText: 'Nice', status: 'ON' }];
    fail(toBuf({ categories: [{ category: 'Food', reviews: r }, { category: 'Food', reviews: r }] }));
  });

  test('rejects duplicate category names ignoring case and spaces', () => {
    const r = [{ reviewText: 'Nice', status: 'ON' }];
    fail(toBuf({ categories: [{ category: 'Food', reviews: r }, { category: ' food ', reviews: r }] }));
  });

  test('rejects duplicate reviewText inside the same category', () => {
    fail(
      toBuf({
        categories: [
          {
            category: 'Food',
            reviews: [
              { reviewText: 'Nice food', status: 'ON' },
              { reviewText: ' nice FOOD ', status: 'OFF' },
            ],
          },
        ],
      })
    );
  });

  test('rejects more than MAX_CATEGORIES categories', () => {
    const categories = Array.from({ length: MAX_CATEGORIES + 1 }, (_, i) => ({
      category: `Category ${i}`,
      reviews: [{ reviewText: `Review ${i}`, status: 'ON' }],
    }));
    fail(toBuf({ categories }));
  });

  test('rejects more than MAX_REVIEWS_TOTAL reviews', () => {
    const perCategory = 100;
    const categoryCount = Math.ceil((MAX_REVIEWS_TOTAL + 1) / perCategory);
    const categories = Array.from({ length: categoryCount }, (_, c) => ({
      category: `Category ${c}`,
      reviews: Array.from({ length: perCategory }, (_, r) => ({
        reviewText: `Review ${c}-${r}`,
        status: 'ON',
      })),
    }));
    fail(toBuf({ categories }));
  });
});

describe('parseReviewJson - error shape and purity', () => {
  test('schema failures include details with path and message', () => {
    const error = fail(toBuf({ categories: [{ category: '', reviews: [] }] }));
    expect(error.details.length).toBeGreaterThan(0);
    expect(error.details[0]).toEqual({ path: expect.any(String), message: expect.any(String) });
  });

  test('parser files never import fs, mongoose, multer or env config (memory-only, pure)', () => {
    const here = path.dirname(fileURLToPath(import.meta.url));
    ['review.parser.js', 'review.schema.js', 'review.constants.js'].forEach((file) => {
      const src = fs.readFileSync(path.join(here, '../../src/modules/reviews', file), 'utf8');
      expect(src).not.toMatch(/from\s+['"](node:)?fs(\/promises)?['"]/);
      expect(src).not.toMatch(/mongoose|multer|config\/env/);
    });
  });
});