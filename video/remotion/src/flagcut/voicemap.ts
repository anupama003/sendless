/**
 * Where each beat's voice lives: the source take (public/vo/<file>.mp3) and its speech chunks in seconds.
 * Generated from the takes' loudness: long pauses between sentences are cut, so the narration runs
 * continuously. Regenerate if a take changes.
 */
/** A chunk is [start, end] in the beat's take, or [start, end, file] to splice in audio from another take. */
export type Chunk = [number, number] | [number, number, string];
export type Voice = { file: string; chunks: Chunk[] };

export const VOICE: Record<string, Voice> = {
  "priya-intro": { file: "story/priya-intro", chunks: [[0, 0.83], [1.02, 3.25], [3.36, 4.87], [5.27, 7.11], [7.5, 10.35]] },
  "flood": { file: "story/flood", chunks: [[0.03, 1.11], [1.21, 2.49], [2.77, 3.46], [3.81, 5.48], [5.82, 6.91], [7.0, 8.34], [8.51, 11.12], [11.59, 12.45], [12.73, 14.35], [14.58, 15.45], [15.73, 17.7], [18.05, 19.55], [19.67, 20.84]] },
  "arjun": { file: "flag/take3", chunks: [[0.0, 0.85], [1.02, 2.47], [2.87, 5.39], [5.69, 8.79]] },
  "meera": { file: "story/meera", chunks: [[0, 0.81], [0.9, 1.66], [2.02, 5.57], [5.8, 7.68]] },
  "dev": { file: "story/dev", chunks: [[0.04, 0.9], [1.04, 1.79], [2.1, 4.93], [5.11, 7.69], [8.06, 9.56]] },
  "problem": { file: "story/problem", chunks: [[0, 1.9], [2.23, 5.38], [5.64, 8.03], [8.32, 11.09]] },
  "breakthrough": { file: "story/breakthrough", chunks: [[0, 1.49], [1.78, 3.12], [3.52, 4.73], [5.07, 7.47], [7.76, 9.16], [9.4, 11.0], [11.28, 13.38], [13.9, 16.35], [16.57, 19.27], [19.5, 20.65], [21.01, 23.81]] },
  "decide": { file: "story/decide", chunks: [[0.03, 1.72], [2.11, 4.05], [4.43, 5.44], [5.59, 8.1], [8.4, 9.82], [10.16, 11.55], [11.91, 13.61], [13.97, 16.56]] },
  "segment": { file: "flag/take", chunks: [[47.36, 52.17], [52.54, 53.83], [54.15, 54.96], [55.17, 56.23]] },
  "channels": { file: "story/channels", chunks: [[0.02, 1.68], [1.91, 3.63], [3.76, 4.52], [4.78, 5.84], [6.21, 8.92], [9.26, 10.7], [10.86, 12.23], [12.54, 15.01]] },
  "config": { file: "flag/take", chunks: [[56.7, 58.77], [59.01, 60.94], [61.25, 63.31], [63.47, 64.62]] },
  "kill": { file: "flag/take", chunks: [[65.2, 66.45], [66.68, 69.1], [69.36, 70.0]] },
  "track": { file: "flag/take3", chunks: [[9.35, 13.74], [14.01, 16.6], [16.8, 17.48]] },
  "result": { file: "flag/take4", chunks: [[0, 1.82], [0.04, 2.6, "flag/take5"], [4.45, 6.39], [6.67, 9.61], [9.97, 11.71], [11.83, 14.58], [14.77, 16.66]] },
  "after": { file: "flag/take3", chunks: [[17.79, 18.51], [19.0, 20.02], [20.31, 23.76], [23.88, 25.43], [25.78, 29.65]] },
  "dev-priya-after": { file: "story/dev-priya-after", chunks: [[0, 2.79], [3.11, 7.31]] },
  "business": { file: "flag/take3", chunks: [[30.12, 31.34], [31.68, 35.03], [35.27, 37.71]] },
  "cta": { file: "story/cta", chunks: [[0.09, 0.63], [1.12, 3.02], [3.36, 4.84], [4.98, 6.91], [7.24, 9.13], [9.45, 10.45], [10.75, 11.59], [11.73, 13.7], [13.98, 14.99], [15.29, 17.93]] },
};
