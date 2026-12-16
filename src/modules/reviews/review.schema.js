import { z } from 'zod';
import {
  MAX_CATEGORY_LENGTH,
  MAX_REVIEW_TEXT_LENGTH,
  REVIEW_STATUS,
} from './review.constants.js';

// status is matched exactly: case-sensitive, not trimmed, no coercion.
const statusSchema = z.enum(Object.values(REVIEW_STATUS));

const reviewSchema = z.strictObject({
  reviewText: z.string().trim().min(1).max(MAX_REVIEW_TEXT_LENGTH),
  status: statusSchema,
});

const categorySchema = z.strictObject({
  category: z.string().trim().min(1).max(MAX_CATEGORY_LENGTH),
  reviews: z.array(reviewSchema).min(1),
});

export const reviewFileSchema = z.strictObject({
  categories: z.array(categorySchema).min(1),
});