export const MAX_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_CATEGORIES = 50;
export const MAX_REVIEWS_TOTAL = 2000;
export const MAX_REVIEW_TEXT_LENGTH = 500;
export const MAX_CATEGORY_LENGTH = 60;

export const REVIEW_STATUS = Object.freeze({ ON: 'ON', OFF: 'OFF' });
export const REVIEW_COLLECTION_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*-reviews$/;
export const MAX_COLLECTION_NAME_LENGTH = 100;
export const MAX_PUBLIC_REVIEWS_PER_CATEGORY = 10;
