import { NextResponse } from "next/server";
import { z } from "zod";
import { dimonaConfigured, mockQuote, quoteShipping } from "@/lib/dimona";

const schema = z.object({
  zipcode: z.string().transform((s) => s.replace(/\D/g, "")).refine((s) => s.length === 8),
  quantity: z.number().int().min(1).max(50),
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Confira o CEP: são 8 números." }, { status: 400 });
  }
  const { zipcode, quantity } = parsed.data;

  if (!dimonaConfigured()) {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Frete indisponível no momento. Tente de novo em alguns minutos." }, { status: 503 });
    }
    return NextResponse.json({ quotes: mockQuote(zipcode), simulated: true });
  }

  try {
    const quotes = await quoteShipping(zipcode, quantity);
    quotes.sort((a, b) => a.value - b.value);
    return NextResponse.json({ quotes, simulated: false });
  } catch (e) {
    console.error("[frete]", e);
    return NextResponse.json(
      { error: "Não conseguimos calcular o frete pra esse CEP. Confira os números e tente de novo." },
      { status: 502 },
    );
  }
}
