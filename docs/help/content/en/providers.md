---
id: providers
order: 5
category: start
route: /settings/model
title: Providers and models
summary: Connect an LLM provider, add models, choose defaults, and test them.
keywords:
  - provider
  - api key
  - model
  - quota
  - endpoint
  - base url
  - health
  - token
  - kunci
---

Open Settings, Model. The page lists every provider you have configured.

## Add a provider

1. Choose Add Model, then Add manually.
2. Pick the model platform, such as OpenAI, Anthropic, Gemini, a compatible gateway, or Custom (OpenAI compatible).
3. Keep or edit the API endpoint. Preset platforms fill their default base URL; the reset button restores it.
4. Paste one API key. For multiple keys, put one per line or separate them with commas so the app can rotate them.
5. Fetch the model list with the search icon, or type model IDs directly.
6. Choose the vision input setting and, for OpenAI-compatible models, the request API (Auto, Chat Completions, or Responses).
7. Confirm to save the provider.

## Manage models

- The switch on a provider enables or disables all of its models.
- Expand a provider to enable one model, configure it, or run a health check. The dot shows the last result and latency.
- The plus button adds models, the pencil edits the endpoint and keys, and the minus removes the provider.
- For new-api providers, the protocol badge cycles between OpenAI, Anthropic, and Gemini per model.

Choose what an assistant uses: open Assistants, edit an assistant, then set Default Configuration, Model. Pick a fixed model or leave Remember last used automatically. The model must be enabled on its provider to appear.

If a model fails, run its health check, then confirm the base URL, key, and protocol. A quota error in a conversation offers a fallback model.

## Choosing a provider

Use an official provider when you want the simplest setup and the provider's native model list. Use a gateway or **Custom (OpenAI compatible)** when you need one endpoint for several models, a local proxy, or a provider that is not in the preset list.

The platform choice controls which fields appear. Bedrock asks for an AWS auth method and region instead of an API key. Gateway providers expose a per-model protocol selector.

## Keys, endpoints, and protocols

- One key is enough for a single account. For rotation, put several keys on separate lines or separate them with commas.
- Keep the base URL exactly as the provider documents it. The reset button restores the preset URL.
- If a gateway serves several protocols, set the protocol per model; a wrong protocol usually appears as a 404 or an unexpected response shape.
- Full URL mode is for endpoints that already include the request path. Leave it off when the app should append the path.

## Health checks and fallback

Run a health check on a model after changing the key or endpoint. The dot shows the last result and latency; a failure includes the error message in the tooltip. If a conversation hits a quota error, the app offers a fallback model so the work can continue.

## Security notes

Provider credentials are stored in the app's provider configuration on this device. Treat them like any other local credential. Remove a provider when you no longer use it, and rotate a key if it may have been exposed.

## Checklist

1. Provider and endpoint saved.
2. At least one model enabled.
3. Health check succeeds.
4. The model appears in the assistant's default model picker.
5. A short test conversation returns an answer.

## Compare provider types

| Type                       | Best for                                            | Watch out                                                |
| -------------------------- | --------------------------------------------------- | -------------------------------------------------------- |
| Official provider          | Simplest setup and the provider's native model list | Some platforms ask for credentials other than an API key |
| Gateway / New API          | One endpoint for several models                     | The protocol can be wrong per model                      |
| Custom (OpenAI compatible) | A local proxy or an unlisted provider               | You must supply the base URL and model IDs               |
| AWS Bedrock                | AWS-managed models                                  | Auth method and region replace the API key               |

## Example: a small gateway setup

You have one gateway URL and three models: a fast chat model, a reasoning model, and a vision model. Add the gateway as **Custom (OpenAI compatible)**, enter the base URL and key, add the three model IDs, then set each model's protocol. Run a health check on each one before making any of them the assistant default.
