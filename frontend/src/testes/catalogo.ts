import type { Catalogo, Genero, Perfume } from "../dominio/tipos";

// Anexo A do spec: código, gênero, referência e características.
const linhas = [
  "HF01|m|One Million|Oriental, amadeirado",
  "HF02|m|212 VIP Men|Especiado, amadeirado",
  "HF03|m|212 VIP Black|Absinto, baunilha",
  "HF04|m|Bleu de Chanel|Toranja, incenso",
  "HF05|m|Sauvage Dior|Fresco, versátil",
  "HF06|m|Sauvage Elixir|Especiado, potente",
  "HF07|m|Armani Code|Elegante, sedutor",
  "HF08|m|Acqua di Gio|Aquático, fresco",
  "HF09|m|Issey Miyake|Cítrico, floral",
  "HF10|m|Phantom|Futurista, adocicado",
  "HF11|m|Azzaro The Most Wanted|Doce, noturno",
  "HF12|m|Invictus Parfum|Fresco, intenso",
  "HF13|m|Creed Aventus|Frutado, esfumaçado",
  "HF14|m|Hacivat|Cítrico, amadeirado",
  "HF15|m|Silver Scent|Doce, marcante",
  "HF16|m|Percival|Aromático, fresco",
  "HF18|f|212 VIP Rosé|Frutado, efervescente",
  "HF19|f|Lady Million|Doce, sofisticado",
  "HF20|f|La Vie Est Belle|Muito doce, clássico",
  "HF21|f|Good Girl|Floral, sedutor",
  "HF22|f|Scandal|Noturno, intenso",
  "HF23|f|Chloé|Romântico, limpo",
  "HF24|f|Olympéa|Marinho, doce",
  "HF25|f|Miss Dior|Romântico, elegante",
  "HF26|f|L'Interdit|Floral branco, intenso",
  "HF27|f|Libre|Empoderado, elegante",
  "HF28|f|My Way|Floral, frutado",
  "HF29|f|J'adore|Clássico, luminoso",
  "HF30|f|Sabah Al Ward|Doce, oriental",
  "HF31|f|Angel|Gourmand, polarizador",
  "HF32|f|Chanel Nº 5|Atalcado, vintage",
  "HF33|f|Fame Couture|Floral, adocicado",
  "HF34|f|Delina|Elegante, romântico",
  "HF35|f|212 Sexy|Sensual, especiado",
  "HF36|f|Sì Passione|Frutado, intenso",
  "HF37|f|Valaya|Limpo, sofisticado",
  "HF38|f|Coco Mademoiselle|Cítrico, elegante",
  "HF39|f|So Scandal|Doce, lácteo",
  "HF40|f|Light Blue|Cítrico, veranil",
  "HF41|m|Stronger|Doce, quente",
  "HF42|m|Althair|Quente, especiado",
  "HF43|m|Bad Boy|Especiado, noturno",
  "HF44|m|Versace Eros|Fresco, baladeiro",
  "HF45|m|Baccarat Rouge 540|Luxuoso, amadeirado",
  "HF46|m|Montblanc Explorer|Fresco, amadeirado",
  "HF47|m|Angels' Share|Alcoólico, quente",
  "HF48|m|Erba Pura|Frutado, potente",
  "HF49|m|Tom Ford Oud Wood|Refinado, amadeirado",
  "HF50|m|Ferrari Black|Frutado, casual",
  "HF51|m|Azzaro Wanted|Vibrante, doce",
  "HF52|m|Acqua di Gio Profondo|Profundo, aquático",
  "HF53|m|God of Fire|Oriental, amadeirado",
];

function perfume(linha: string): Perfume {
  const [codigo = "", genero, ref = "", notas = ""] = linha.split("|");
  return { codigo, ref, notas, genero: genero as Genero, esgotado: [], foto: null };
}

export const perfumes: Perfume[] = linhas.map(perfume);

export const catalogo: Catalogo = {
  whatsapp: "5581999030349",
  minimo_atacado: 10,
  originais: true,
  precos: { 100: 13000, 30: 5000 },
  precos_atacado: { 100: 5990, 30: 3490 },
  perfumes,
};
