import type { Metadata } from "next";
import ShareTool from "./tool";
export const metadata: Metadata = { title: "Personal invitation links", robots: { index: false } };
export default function Page() { return <ShareTool />; }
