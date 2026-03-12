# AI Translation Setup Guide

This guide explains how to configure and use AI-powered translation suggestions in Koto.

## Overview

Koto supports AI-powered translation suggestions using multiple providers:
- **OpenAI** - GPT-4 and GPT-3.5 models
- **DeepSeek** - Cost-effective alternative with good performance
- **Custom** - Any OpenAI-compatible API endpoint

## Setting Up AI Translation

### 1. Navigate to Settings

1. Click on **Settings > AI Provider** in the sidebar
2. Or go directly to `/settings`

### 2. Choose Your Provider

Select your preferred AI provider from the available options:

#### OpenAI
- Best quality translations with GPT-4
- Requires an OpenAI API key
- Get your API key at: https://platform.openai.com/api-keys

#### DeepSeek
- Cost-effective alternative (significantly cheaper than OpenAI)
- Good translation quality
- Get your API key at: https://platform.deepseek.com/api-keys

#### Custom Provider
- Use any OpenAI-compatible API endpoint
- Configure custom base URL and model name
- Suitable for self-hosted models or alternative providers

### 3. Configure Settings

1. **API Key**: Enter your API key for the selected provider
2. **Model**: Choose the AI model to use (provider-specific)
3. **Advanced Settings**:
   - **Temperature** (0.0-1.0): Controls creativity (lower = more consistent, higher = more creative)
   - **Max Tokens**: Maximum response length (default: 500)

### 4. Test Connection

Click **Test Connection** to verify your configuration is working correctly.

### 5. Save Settings

Click **Save Settings** to store your configuration securely.

## Using AI Suggestions

### In the Translation Table

1. Navigate to the **Translations** page
2. Click on any translation cell to edit
3. Click the **AI Suggest** button in the edit dialog
4. The AI will generate a translation based on:
   - The source text (English)
   - The translation key context
   - The target language

### Features

- **Contextual Translation**: AI considers the translation key and description for better context
- **Multiple Languages**: Supports all configured languages in your project
- **Fallback Mode**: If no AI provider is configured, basic placeholder translations are provided
- **Error Handling**: Clear error messages guide you to fix configuration issues

## Security & Privacy

- **Secure Storage**: API keys are stored securely in the database
- **User-Specific**: Each user can configure their own AI provider
- **Masked Display**: API keys are masked in the UI for security
- **No Sharing**: Your API keys are never shared with other users

## Environment Variables (Optional)

You can also configure default AI providers using environment variables:

```env
# For OpenAI
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=gpt-4-turbo-preview

# For DeepSeek
DEEPSEEK_API_KEY=your_api_key_here
```

Environment variables serve as fallbacks when user-specific settings are not configured.

## Troubleshooting

### "AI provider not configured" Message
- Go to Settings > AI Provider
- Configure and save your API key
- Test the connection

### "Failed to get AI suggestion" Error
- Verify your API key is valid
- Check your API quota/credits
- Ensure you have internet connectivity
- Try the Test Connection button in settings

### Translations Not Appearing
- Make sure you clicked Save after the AI suggestion
- Check if the suggestion was successfully generated
- Verify the target language is supported

## Cost Considerations

### OpenAI Pricing
- GPT-4 Turbo: ~$0.01 per 1K input tokens, $0.03 per 1K output tokens
- GPT-3.5 Turbo: ~$0.0005 per 1K input tokens, $0.0015 per 1K output tokens

### DeepSeek Pricing
- Significantly cheaper than OpenAI (approximately 1/10th the cost)
- Check current pricing at https://platform.deepseek.com/pricing

### Cost Optimization Tips
- Use lower temperature values for consistent translations
- Limit max tokens to what's necessary
- Consider using DeepSeek for bulk translations
- Use GPT-4 only for critical or complex translations

## Best Practices

1. **Review AI Translations**: Always have a native speaker review AI-generated translations
2. **Provide Context**: Add descriptions to translation keys for better AI understanding
3. **Batch Operations**: Process multiple translations at once to optimize API usage
4. **Monitor Usage**: Keep track of your API usage to avoid unexpected costs
5. **Test First**: Use the Test Connection feature before bulk operations

## Support

If you encounter issues or have questions about AI translations:
1. Check this documentation
2. Review the error messages in the application
3. Contact your administrator for help with API keys
4. Submit an issue on the project repository