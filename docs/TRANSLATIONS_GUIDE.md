# Translations Guide

## Overview
The Translations page in Koto allows you to manage languages and track translation progress across all your projects.

## Initial Setup

### Step 1: Seed Languages
Before you can use the translations feature, you need to populate the database with available languages.

Run the following command in your terminal:
```bash
npm run seed:languages
```

This will add 50+ languages to your database, including:
- Major languages (English, Spanish, French, German, Chinese, etc.)
- Regional variants (Portuguese Brazil, Chinese Traditional)
- RTL languages (Arabic, Hebrew)
- And many more!

### Step 2: Enable Languages
After seeding, navigate to the Translations page and click "Manage Languages" to:
1. Select which languages you want to enable for your projects
2. Search for languages by name, code, or emoji flag
3. Save your selection

## Features

### Language Management
- **Enable/Disable Languages**: Control which languages are available for translation
- **Search & Filter**: Quickly find languages using the search bar
- **Visual Selection**: See language flags and native names for easy identification
- **RTL Support**: Properly handles right-to-left languages

### Translation Overview
The page displays key metrics:
- **Total Keys**: Number of translation keys across all projects
- **Translated**: Keys that have been translated
- **Pending Review**: Translations waiting for approval
- **Languages**: Number of enabled languages
- **Average Progress**: Overall translation completion percentage

### Language Table
View all languages with:
- Language name and native name
- Language code (ISO 639-1)
- Translation progress bar
- Enable/disable status
- Quick actions menu

### Recent Activity
Track recent translation activities:
- Key translations
- Language and translator information
- Status (approved, review, draft)
- Timestamps

## How Translations Work

1. **Project Level**: Each project can have its own set of enabled languages
2. **Key-Based**: Translations are organized by keys (e.g., `common.button.save`)
3. **Progress Tracking**: Automatic calculation of translation completion
4. **Review Workflow**: Translations can go through review before approval

## API Integration

The translations system integrates with:
- `/api/languages` - Language CRUD operations
- `/api/translations` - Translation management
- `/api/projects/[slug]/keys` - Project-specific translation keys

## Best Practices

1. **Start with Core Languages**: Enable only the languages you actively support
2. **Use Namespaces**: Organize keys with namespaces (e.g., `auth.login.title`)
3. **Review Process**: Set up review workflows for quality assurance
4. **Regular Updates**: Keep translations synchronized across projects

## Troubleshooting

### No Languages Showing
- Run `npm run seed:languages` to populate the database
- Check MongoDB connection in your `.env.local` file
- Verify the languages collection exists in your database

### Languages Not Saving
- Ensure you have proper authentication
- Check browser console for API errors
- Verify MongoDB write permissions

### Progress Not Updating
- Translation progress is calculated based on completed translations
- Refresh the page to see updated statistics
- Check that translation keys are properly linked to languages

## Next Steps

After setting up languages:
1. Navigate to a specific project
2. Go to the project's Keys page
3. Add translation keys
4. Start translating content for each enabled language
5. Use the Review Queue to approve translations

## Import/Export (Coming Soon)
Future updates will include:
- Import translations from JSON/CSV files
- Export translations for external translation services
- Bulk translation management
- Integration with translation APIs