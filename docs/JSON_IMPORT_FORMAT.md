# JSON Review Import Format

## Required format
```json
{
  "categories": [
    {
      "category": "Food",
      "reviews": [
        {
          "reviewText": "Amazing food and service 😊",
          "status": "ON"
        },
        {
          "reviewText": "Loved the food ❤️",
          "status": "OFF"
        }
      ]
    },
    {
      "category": "Service",
      "reviews": [
        {
          "reviewText": "Very friendly staff 😊",
          "status": "ON"
        }
      ]
    }
  ]
}
```

## Rules
- Root must be an object with a `categories` array.
- Category names must be unique within the file.
- A category may contain multiple reviews.
- Each review must contain non-empty `reviewText` and `status`.
- Status must be exactly `ON` or `OFF`.
- Preserve uploaded status.
- Reject malformed JSON and invalid fields.
- Duplicate review text within a category is rejected after an explicitly documented normalization policy.
- Validate the complete file before any database mutation.
- Read JSON in memory only. Never write it to an uploads directory or persistent disk.
- Add server-generated timestamps and `usedAt: null` for imported records.
- Replacement must not begin until validation succeeds.

## Example validation errors
- `categories[1].category`: duplicate category name.
- `categories[0].reviews[2].status`: expected ON or OFF.
- `categories[0].reviews[0].reviewText`: must not be empty.

Maximum file size and maximum item counts remain to be decided and must be documented before implementation.
