# Quizlet Reimagined — AI Study Buddy & AR Glasses

[Open the live website](https://quizlet-ar-learning-concept-erink.eku2101.chatgpt.site/) · [Try a practice question](https://quizlet-ar-learning-concept-erink.eku2101.chatgpt.site/#study-buddy/practice) · [Visit the café](https://quizlet-ar-learning-concept-erink.eku2101.chatgpt.site/#glasses/cafe)

How can a learner take a phrase from a flashcard into a conversation? This independent student project explores that question through a study workspace and a simulated pair of augmented reality glasses. It has no affiliation with Quizlet.

## Try the demo

- **AI Study Buddy** lets you pick a card, try an answer, ask for up to two hints, and revise. Compare your reasoning with a sample partner or explore class patterns in Teacher View.
- **Café English** follows one study set through four activities. Prepare a request, read the menu, practice ordering with a classmate, and review the phrases together. Choose **Pair demo glasses** and switch on **AI Study Buddy** to see optional cues.
- **AR Glasses** lets you turn the 3D model, compare frame colors, and try it on using a sample portrait, a local photo, or your camera. Explore math, science, and language activities through the lenses.

For a guided tour, select **Present project** on the home page. The nine stops include presenter notes. Accessibility options include larger text, stronger contrast, and reduced motion.

## Run the demo locally

Use Node.js 22.13 or newer and a browser with WebGL. The frontend includes its libraries and assets, so you can start it without installing packages.

```sh
git clone https://github.com/eku2101/quizlet-ar-learning-concept.git
cd quizlet-ar-learning-concept
node serve.mjs
```

Open [http://127.0.0.1:4317](http://127.0.0.1:4317). Press Ctrl+C to stop the server.

The local preview serves the interactive frontend only. Study activities, partner examples, teacher data, and Bluetooth pairing are simulated. The virtual mirror processes faces in the browser. Camera access is optional and requires permission.

## Live conversation and tests

**Talk to Buddy** uses server routes for chat and voice transcription. The hosted version requires ChatGPT sign-in, an API key on the server, and an active verified free-credit period. The preview above does not connect to these services.

The server reads `OPENAI_API_KEY` and `STUDY_BUDDY_FREE_CREDITS_UNTIL` from its runtime environment. The latter is the expiration timestamp of a verified grant. Missing or expired grants pause live requests. Keep credentials out of the repository and browser code. The project uses the free-credit limit described in [server/free-credits.mjs](server/free-credits.mjs).

Run the automated tests from the repository root. They use simulated service responses and require no API key.

```sh
node --test server/mentor.test.mjs server/voice.test.mjs server/free-credits.test.mjs
```

## Source guide

| Path | Contents |
| --- | --- |
| [public/](public/) | HTML, styles, study activities, 3D scenes, and local face tracking |
| [app/api/mentor/](app/api/mentor/) | Status, chat, and transcription routes |
| [server/](server/) | Mentor and voice logic, credit checks, and tests |
| [worker/](worker/) | Worker entry point for the hosted site |
| [CAFE-SCENARIO.md](CAFE-SCENARIO.md) | Walkthrough of the café activity and background image credit |

This repository contains a snapshot of the published website. The live site is hosted separately on ChatGPT Sites.

## Credits

The design draws on [Quizlet](https://quizlet.com/). The 3D viewer uses [Three.js](public/assets/THREE-LICENSE.txt) under the MIT license. Local face tracking uses [MediaPipe](public/assets/mediapipe/LICENSE.txt) under Apache 2.0. The [asset notes](asset-sources.json) credit the portraits of Ada Lovelace and Katherine Johnson and document the generated settings.
