import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";

/** Schema shared by the browser editor and server-side import, so imported content round-trips. */
export const baseExtensions = [
  StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
  Underline,
];
