import { notFound } from "next/navigation";
import { TexSheet } from "./TexSheet";

// Só em desenvolvimento: desenha cada estampa em cada cor para virar textura do render no Blender.
export default function DevTex() {
  if (process.env.NODE_ENV === "production") notFound();
  return <TexSheet />;
}
