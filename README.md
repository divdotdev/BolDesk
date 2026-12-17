# BolDesk

[Open the live app](https://boldesk-divdotdev.vercel.app) · [Divyansh Agarwal’s portfolio](https://www.divyanshagarwal.online/)

BolDesk helps a small business owner turn a voice note or pasted chat into a sales enquiry. The owner reviews the result, drafts a response and tracks the next call. Click **Explore demo** for fictional customers, or choose **Paste text → Try example → Analyse enquiry** for a full walkthrough.

![Overview with fictional customers](docs/dashboard.png)

## Problem and inspiration

A print shop receives a request for 50 T-shirts by Friday and a call tomorrow. Replaying a voice note gives context, but the owner still needs to track two different dates, the quote and the customer. A missed callback can mean a missed sale.

[Tech.eu reported on 23 July 2026](https://tech.eu/2026/07/23/telli-secures-15m-seed-to-automate-customer-facing-operations) that Berlin startup telli raised a $15 million seed round led by redalpine. That falls within six months of the 18 December 2026 assignment deadline. [telli’s enterprise offering](https://www.telli.com/pricing) automates customer communication across channels and uses annual commitments with usage-based rates.

BolDesk focuses on one owner-operated workflow for Indian printers, caterers and other small sellers. Owners can bring messages from multiple sources without connecting their accounts. They decide what to save and send. A possible commercial model is free single-device use plus paid collaboration for shops with staff. Willingness to pay has yet to be tested.

## Working features

- Record in a supported browser with microphone permission, upload up to 90 seconds of audio under 15 MB, or paste up to 5,000 characters.
- Review the transcript and extracted fields. Compare total budget with budget per unit. Edit a suggested English or Hinglish reply and copy it.
- Create, search, filter, edit and delete enquiries. Open a pipeline card to change status. Won and lost records leave the follow-up list.
- Group customers by phone or, when missing, exact name. Export the active workspace as JSON. Demo data is temporary.

![Sales pipeline](docs/pipeline.png)

## AI and architecture

1. React and Vite serve the UI. Web Audio decodes the recording at 16 kHz. In [speech.js](speech.js), [Transformers.js](https://github.com/huggingface/transformers.js) (Apache-2.0) runs the [quantized multilingual Whisper tiny model](https://huggingface.co/Xenova/whisper-tiny) in the browser. The original [OpenAI Whisper repository](https://github.com/openai/whisper) publishes its code and weights under MIT. The first transcription requires network access for model files.
2. The editable text and local calendar date go to a Node.js serverless function on Vercel. [api/analyse.js](api/analyse.js) uses a small multinomial naive Bayes intent classifier with hand-labelled examples and Laplace smoothing. Separate rules parse common English and Romanized Hinglish phrases, numbers and dates. Unknown words can yield Other. Replies use editable templates. No LLM API key is required.
3. [db.js](db.js) stores approved enquiries in PostgreSQL via [PGlite](https://github.com/electric-sql/pglite) using IndexedDB. The demo uses separate in-memory records. The Vite development middleware calls the same analysis handler as production.

## Run locally

Use Node.js 22.12+ and npm. No environment file is required.

```sh
git clone https://github.com/divdotdev/BolDesk.git
cd BolDesk
npm ci
npm test
npm run dev
```

Open the local URL printed by Vite. Run `npm run build` for a production build. Deploy the repository root as a Vite project on Vercel so the serverless API and UI share an origin. Static hosting of dist alone omits the analysis endpoint.

## Verification and boundaries

The tests cover callback versus delivery dates, Hinglish, missing details, complaint intent and spoken amounts. For a manual check, try the sample message, verify ₹300 per shirt, save, reload, then change the status to Won. Confirm that the amount moves out of the open pipeline.

Use fictional or consented data. Audio stays on the device, while text is sent for analysis. Anyone using the same browser profile can access saved records. Clearing storage removes them. Export is a download only. There is no cloud sync, account login, WhatsApp connection, automatic sending or background notification. The model can mishear names and amounts, particularly with code-switching. Check all fields before acting. An edited reply is a copy-only draft.

## Future work

Measure field-level errors on consented multilingual examples, improve date disambiguation, support authenticated shared workspaces and backup restoration, and add opt-in reminders and printable quotations.
