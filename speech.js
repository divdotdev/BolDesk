import { pipeline, env } from "@huggingface/transformers";
env.allowLocalModels = false;
env.backends.onnx.wasm.numThreads = 1;
let model;
export async function transcribe(file, language, report) {
  if (file.size > 15e6) throw Error("Choose an audio file under 15 MB.");
  const ctx = new AudioContext({ sampleRate: 16000 });
  let decoded;
  try {
    decoded = await ctx.decodeAudioData(await file.arrayBuffer());
  } finally {
    await ctx.close();
  }
  if (decoded.duration > 90) throw Error("Use a clip under 90 seconds.");
  model ??= await pipeline(
    "automatic-speech-recognition",
    "Xenova/whisper-tiny",
    {
      dtype: "q8",
      progress_callback: (p) =>
        p.status === "progress" &&
        report(
          "Loading Whisper · " +
            p.file.split("/").pop() +
            " " +
            Math.floor(p.progress) +
            "%",
        ),
    },
  );
  report("Transcribing locally…");
  return (
    await model(decoded.getChannelData(0), {
      language,
      task: "transcribe",
      chunk_length_s: 25,
      stride_length_s: 4,
    })
  ).text.trim();
}
