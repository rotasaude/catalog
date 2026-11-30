import { describe, expect, it } from "vitest";
import raw from "./funcionalidades.json";
import { catalog, deliveredCount, findFeature, neighbours, validateCatalog } from "./catalog";
import type { Catalog } from "./types";
import { formatRanges, formatValidating } from "../pages/ModuleList";

const clone = (): Catalog => JSON.parse(JSON.stringify(raw));

describe("validateCatalog", () => {
  it("aceita o conteúdo publicado", () => {
    expect(validateCatalog(clone())).toEqual([]);
  });

  it("acusa slug repetido", () => {
    const data = clone();
    data.modules[1].features[1].slug = data.modules[1].features[0].slug;
    expect(validateCatalog(data)).toContain(`slug repetido: ${data.modules[1].features[0].slug}`);
  });

  it("acusa tela que não existe no mapa de surfaces", () => {
    const data = clone();
    data.modules[1].features[0].surfaces = ["recepcao"];
    expect(validateCatalog(data)).toContain("F-02.1: tela desconhecida recepcao");
  });

  it("acusa funcionalidade sem descrição", () => {
    const data = clone();
    data.modules[1].features[0].description = "  ";
    expect(validateCatalog(data)).toContain("F-02.1: sem descrição");
  });

  it("acusa módulo de ciclo que não existe", () => {
    const data = clone();
    data.modules[0].cycle = 9;
    expect(validateCatalog(data)).toContain("módulo 01: ciclo desconhecido 9");
  });

  it("acusa status que não existe no mapa de statuses", () => {
    const data = clone();
    data.modules[2].status = "beta";
    data.modules[2].features[0].status = "beta";
    expect(validateCatalog(data)).toEqual(
      expect.arrayContaining(["módulo 03: status desconhecido beta", "F-03.1: status desconhecido beta"])
    );
  });
});

describe("consultas", () => {
  it("encontra a funcionalidade pelo slug, com o módulo e a posição", () => {
    const hit = findFeature("f-03.1");
    expect(hit?.feature.title).toMatch(/Classificação previsível/);
    expect(hit?.module.id).toBe("03");
    expect(hit?.index).toBe(0);
  });

  it("devolve undefined para slug inválido", () => {
    expect(findFeature("f-99.1")).toBeUndefined();
  });

  it("anterior e próxima ficam dentro do mesmo módulo", () => {
    const first = findFeature("f-04.1")!;
    expect(neighbours(first)).toEqual({ prev: undefined, next: first.module.features[1] });
    const last = findFeature("f-04.7")!;
    expect(neighbours(last).next).toBeUndefined();
    expect(neighbours(last).prev?.id).toBe("F-04.6");
  });

  it("conta como entregues as funcionalidades que não estão planejadas", () => {
    const m10 = catalog.modules.find((m) => m.id === "10")!;
    expect(deliveredCount(m10)).toBe(6);
    expect(m10.features).toHaveLength(7);
  });
});

describe("módulo 18", () => {
  it("entra no ciclo 2 com as 8 funcionalidades e a nota de go-live da ficha da escuta", () => {
    const m18 = catalog.modules.find((m) => m.id === "18")!;
    expect(m18.cycle).toBe(2);
    expect(m18.features.map((f) => f.id)).toEqual(
      ["F-18.1", "F-18.2", "F-18.3", "F-18.4", "F-18.5", "F-18.6", "F-18.7", "F-18.8"]
    );
    expect(findFeature("f-18.5")?.feature.note).toMatch(/SIGTAP/);
  });
});

describe("módulo 19", () => {
  it("entra no ciclo 2 com as 29 funcionalidades, a assinatura e a receita controlada em validação e os documentos disponíveis", () => {
    const m19 = catalog.modules.find((m) => m.id === "19")!;
    expect(m19.cycle).toBe(2);
    expect(m19.status).toBe("validating");
    expect(m19.features.map((f) => f.id)).toEqual(
      Array.from({ length: 29 }, (_, i) => `F-19.${i + 1}`)
    );
    for (const f of m19.features.slice(0, 7)) expect(f.status).toBe("available");
    for (const f of m19.features.slice(7, 15)) {
      expect(f.status).toBe("validating");
      expect(f.note).toMatch(/simulado/);
    }
    for (const f of m19.features.slice(15, 23)) expect(f.status).toBe("available");
    for (const f of m19.features.slice(23)) {
      expect(f.status).toBe("validating");
      expect(f.note).toMatch(/simulado/);
    }
    expect(findFeature("f-19.6")?.feature.note).toMatch(/e-SUS PEC real/);
  });
});

describe("módulo 20", () => {
  it("entra no ciclo 2 com as 6 funcionalidades, a página do PEC em validação", () => {
    const m20 = catalog.modules.find((m) => m.id === "20")!;
    expect(m20.cycle).toBe(2);
    expect(m20.status).toBe("validating");
    expect(m20.features.map((f) => f.id)).toEqual(Array.from({ length: 6 }, (_, i) => `F-20.${i + 1}`));
    for (const f of m20.features.slice(0, 5)) expect(f.status).toBe("available");
    expect(findFeature("f-20.1")?.feature.note).toMatch(/e-SUS PEC real/);
    const pec = findFeature("f-20.6")!.feature;
    expect(pec.status).toBe("validating");
    expect(pec.note).toMatch(/PEC simulado/);
  });
});

describe("formatRanges", () => {
  it("junta ids consecutivos em faixas", () => {
    expect(formatRanges(["02", "03", "04"])).toBe("02 a 04");
    expect(formatRanges(["02", "03", "05", "07", "08"])).toBe("02 a 03, 05 e 07 a 08");
    expect(formatRanges(["09"])).toBe("09");
  });
});

describe("formatValidating", () => {
  it("um, dois e três módulos", () => {
    expect(formatValidating(["19"])).toBe("o 19 está");
    expect(formatValidating(["19", "20"])).toBe("o 19 e o 20 estão");
    expect(formatValidating(["19", "20", "21"])).toBe("o 19, o 20 e o 21 estão");
    expect(formatValidating(["19", "20", "21", "22"])).toBe("o 19, o 20, o 21 e o 22 estão");
    expect(formatValidating(["19", "20", "21", "22", "23"])).toBe("o 19, o 20, o 21, o 22 e o 23 estão");
    expect(formatValidating(["19", "20", "21", "22", "23", "24"])).toBe("o 19, o 20, o 21, o 22, o 23 e o 24 estão");
    expect(formatValidating(["19", "20", "21", "22", "23", "24", "25"])).toBe("o 19, o 20, o 21, o 22, o 23, o 24 e o 25 estão");
    expect(formatValidating(["19", "20", "21", "22", "23", "24", "25", "26a"])).toBe("o 19, o 20, o 21, o 22, o 23, o 24, o 25 e o 26a estão");
    expect(formatValidating(["19", "20", "21", "22", "23", "24", "25", "26a", "27a"])).toBe("o 19, o 20, o 21, o 22, o 23, o 24, o 25, o 26a e o 27a estão");
    expect(formatValidating(["19", "20", "21", "22", "23", "24", "25", "26a", "27a", "28"])).toBe("o 19, o 20, o 21, o 22, o 23, o 24, o 25, o 26a, o 27a e o 28 estão");
    expect(formatValidating(["19", "20", "21", "22", "23", "24", "25", "26a", "27a", "28", "29"])).toBe("o 19, o 20, o 21, o 22, o 23, o 24, o 25, o 26a, o 27a, o 28 e o 29 estão");
    expect(formatValidating(["19", "20", "21", "22", "23", "24", "25", "26a", "27a", "28", "29", "30"])).toBe("o 19, o 20, o 21, o 22, o 23, o 24, o 25, o 26a, o 27a, o 28, o 29 e o 30 estão");
    expect(formatValidating(["19", "20", "21", "22", "23", "24", "25", "26a", "27a", "28", "29", "30", "31"])).toBe("o 19, o 20, o 21, o 22, o 23, o 24, o 25, o 26a, o 27a, o 28, o 29, o 30 e o 31 estão");
    expect(formatValidating(["19", "20", "21", "22", "23", "24", "25", "26a", "27a", "28", "29", "30", "31", "32"])).toBe("o 19, o 20, o 21, o 22, o 23, o 24, o 25, o 26a, o 27a, o 28, o 29, o 30, o 31 e o 32 estão");
    expect(formatValidating(["19", "20", "21", "22", "23", "24", "25", "26a", "27a", "28", "29", "30", "31", "32", "33"])).toBe("o 19, o 20, o 21, o 22, o 23, o 24, o 25, o 26a, o 27a, o 28, o 29, o 30, o 31, o 32 e o 33 estão");
  });
});

describe("módulo 21", () => {
  it("entra no ciclo 2: entrada FHIR e PEC em validação, o resto disponível", () => {
    const m21 = catalog.modules.find((m) => m.id === "21")!;
    expect(m21.cycle).toBe(2);
    expect(m21.status).toBe("validating");
    expect(m21.features.map((f) => f.id)).toEqual(Array.from({ length: 34 }, (_, i) => `F-21.${i + 1}`));
    for (const id of ["f-21.1", "f-21.2", "f-21.3", "f-21.4", "f-21.5", "f-21.6", "f-21.8", "f-21.9", "f-21.10", "f-21.12", "f-21.13"]) {
      expect(findFeature(id)?.feature.status).toBe("available");
    }
    const fhir = findFeature("f-21.7")!.feature;
    expect(fhir.status).toBe("validating");
    expect(fhir.note).toMatch(/laboratório simulado/);
    expect(findFeature("f-21.1")?.feature.note).toMatch(/fora de produção/);
    const pec = findFeature("f-21.11")!.feature;
    expect(pec.status).toBe("validating");
    expect(pec.note).toMatch(/PEC real/);
  });

  it("21b, laboratório municipal: só a entrada dos aparelhos em validação; ICP e etiqueta com nota", () => {
    for (const id of ["f-21.14", "f-21.15", "f-21.16", "f-21.17", "f-21.18", "f-21.20", "f-21.21", "f-21.22", "f-21.23", "f-21.24"]) {
      expect(findFeature(id)?.feature.status).toBe("available");
    }
    const hl7 = findFeature("f-21.19")!.feature;
    expect(hl7.status).toBe("validating");
    expect(hl7.note).toMatch(/middleware simulado/);
    expect(findFeature("f-21.14")?.feature.note).toMatch(/fora de produção/);
    expect(findFeature("f-21.20")?.feature.note).toMatch(/ICP-Brasil/);
    expect(findFeature("f-21.16")?.feature.note).toMatch(/impressora/);
    expect(findFeature("f-21.24")?.feature.description).toMatch(/nunca para o cidadão/);
  });

  it("21c, qualidade e insumos: só o controle pela HL7 em validação, até haver middleware real", () => {
    const m21 = catalog.modules.find((m) => m.id === "21")!;
    expect(m21.description).toMatch(/controle de qualidade/);
    expect(m21.description).toMatch(/lote do reagente/);
    for (const id of ["f-21.25", "f-21.26", "f-21.27", "f-21.29", "f-21.30", "f-21.31", "f-21.32", "f-21.33", "f-21.34"]) {
      expect(findFeature(id)?.feature.status).toBe("available");
    }
    const hl7 = findFeature("f-21.28")!.feature;
    expect(hl7.status).toBe("validating");
    expect(hl7.note).toMatch(/middleware simulado/);
    expect(hl7.note).toMatch(/middleware real/);
    expect(hl7.surfaces).toEqual([ "bastidores" ]);
    expect(findFeature("f-21.25")?.feature.surfaces).toEqual([ "plataforma", "secretaria" ]);
    expect(findFeature("f-21.27")?.feature.note).toMatch(/responsável técnico/);
    expect(findFeature("f-21.32")?.feature.description).toMatch(/a abertura de embalagem não/);
    expect(findFeature("f-21.34")?.feature.description).toMatch(/nada é baixado/);
  });
});

describe("módulo 22", () => {
  it("entra no ciclo 2 depois do 21: só o arquivo BPA em validação, até a importação real no BPA Magnético", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids.indexOf("22")).toBe(ids.indexOf("21") + 1);
    const m22 = catalog.modules.find((m) => m.id === "22")!;
    expect(m22.cycle).toBe(2);
    expect(m22.status).toBe("validating");
    expect(m22.name).toBe("Procedimentos e faturamento");
    expect(m22.description).toMatch(/BPA Magnético/);
    expect(m22.description).toMatch(/UBS/);
    expect(m22.features.map((f) => f.id)).toEqual(Array.from({ length: 7 }, (_, i) => `F-22.${i + 1}`));
    for (const id of ["f-22.1", "f-22.2", "f-22.3", "f-22.4", "f-22.5", "f-22.7"]) {
      expect(findFeature(id)?.feature.status).toBe("available");
    }
    const bpa = findFeature("f-22.6")!.feature;
    expect(bpa.status).toBe("validating");
    expect(bpa.note).toMatch(/BPA Magnético/);
    expect(bpa.note).toMatch(/09\/07\/2026/);
    expect(findFeature("f-22.1")?.feature.surfaces).toEqual([ "plataforma", "secretaria" ]);
    expect(findFeature("f-22.2")?.feature.description).toMatch(/nunca impede/);
    expect(findFeature("f-22.3")?.feature.surfaces).toEqual([ "bastidores" ]);
    expect(findFeature("f-22.7")?.feature.surfaces).toEqual([ "secretaria", "cidadao" ]);
  });
});

describe("módulo 23", () => {
  it("entra no ciclo 2 depois do 22: a prévia e a busca ativa em validação até a cidade piloto", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids.indexOf("23")).toBe(ids.indexOf("22") + 1);
    const m23 = catalog.modules.find((m) => m.id === "23")!;
    expect(m23.cycle).toBe(2);
    expect(m23.status).toBe("validating");
    expect(m23.name).toBe("Linhas de cuidado");
    expect(m23.description).toMatch(/busca ativa/);
    expect(m23.description).toMatch(/estimativa/);
    expect(m23.features.map((f) => f.id)).toEqual(Array.from({ length: 8 }, (_, i) => `F-23.${i + 1}`));
    for (const id of ["f-23.1", "f-23.2", "f-23.3", "f-23.4", "f-23.5", "f-23.7", "f-23.8"]) {
      expect(findFeature(id)?.feature.status).toBe("available");
    }
    const preview = findFeature("f-23.6")!.feature;
    expect(preview.status).toBe("validating");
    expect(preview.note).toMatch(/SIAPS/);
    expect(findFeature("f-23.1")?.feature.surfaces).toEqual([ "plataforma", "secretaria" ]);
    expect(findFeature("f-23.3")?.feature.description).toMatch(/médico ou enfermeiro/);
    expect(findFeature("f-23.4")?.feature.description).toMatch(/não acompanhado/);
    expect(findFeature("f-23.4")?.feature.surfaces).toEqual([ "bastidores" ]);
    expect(findFeature("f-23.7")?.feature.surfaces).toEqual([ "cidadao" ]);
    expect(findFeature("f-23.8")?.feature.surfaces).toEqual([ "cidadao" ]);
  });
});

describe("módulo 24 (24a)", () => {
  it("entra no ciclo 2 depois do 23: fichas de cadastro em validação", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids.indexOf("24")).toBe(ids.indexOf("23") + 1);
    const m24 = catalog.modules.find((m) => m.id === "24")!;
    expect(m24.cycle).toBe(2);
    expect(m24.status).toBe("validating");
    expect(m24.description).toMatch(/24 meses/);
    expect(m24.features.slice(0, 8).map((f) => f.id)).toEqual(Array.from({ length: 8 }, (_, i) => `F-24.${i + 1}`));
    for (const id of ["f-24.1", "f-24.2", "f-24.3", "f-24.4", "f-24.5", "f-24.6", "f-24.8"]) {
      expect(findFeature(id)?.feature.status).toBe("available");
    }
    const fichas = findFeature("f-24.7")!.feature;
    expect(fichas.status).toBe("validating");
    expect(fichas.note).toMatch(/SIAPS/);
    expect(findFeature("f-24.1")?.feature.surfaces).toEqual([ "plataforma", "secretaria" ]);
    expect(findFeature("f-24.3")?.feature.description).toMatch(/sem CPF/);
    expect(findFeature("f-24.3")?.feature.description).toMatch(/duplicad/);
    expect(findFeature("f-24.5")?.feature.description).toMatch(/recusa/);
    expect(findFeature("f-24.7")?.feature.surfaces).toEqual([ "bastidores" ]);
    expect(findFeature("f-24.8")?.feature.surfaces).toEqual([ "bastidores" ]);
  });
});

describe("módulo 24 (24b)", () => {
  it("visita e atividade coletiva entram no 24: fichas e sincronização em validação, sem dado clínico do cidadão", () => {
    const m24 = catalog.modules.find((m) => m.id === "24")!;
    expect(m24.name).toBe("Atendimento domiciliar e coletivo");
    expect(m24.status).toBe("validating");
    expect(m24.description).toMatch(/visitas do dia/);
    expect(m24.description).toMatch(/atividades coletivas/);
    expect(m24.features.slice(0, 17).map((f) => f.id)).toEqual(Array.from({ length: 17 }, (_, i) => `F-24.${i + 1}`));
    for (const n of [9, 10, 12, 14, 15, 16]) expect(findFeature(`f-24.${n}`)?.feature.status).toBe("available");
    for (const n of [11, 13]) {
      const ficha = findFeature(`f-24.${n}`)!.feature;
      expect(ficha.status).toBe("validating");
      expect(ficha.note).toMatch(/PEC real/);
      expect(ficha.note).toMatch(/SIAPS/);
      expect(ficha.surfaces).toEqual([ "bastidores" ]);
    }
    expect(findFeature("f-24.11")?.feature.note).toMatch(/mais de uma do mesmo profissional no mesmo dia/);
    const sync = findFeature("f-24.17")!.feature;
    expect(sync.surfaces).toEqual([ "secretaria", "bastidores" ]);
    expect(findFeature("f-24.9")?.feature.surfaces).toEqual([ "plataforma", "secretaria" ]);
    expect(findFeature("f-24.14")?.feature.surfaces).toEqual([ "secretaria", "cidadao" ]);
    expect(findFeature("f-24.15")?.feature.surfaces).toEqual([ "secretaria", "cidadao" ]);
    expect(findFeature("f-24.15")?.feature.description).toMatch(/Visita do agente de saúde/);
    expect(findFeature("f-24.15")?.feature.description).toMatch(/recusada ou com a pessoa ausente nunca aparece/);
    expect(findFeature("f-24.12")?.feature.description).toMatch(/Saúde na Escola ficam para o próximo ciclo/);
    const text = JSON.stringify(m24.features.slice(8, 17));
    expect(text).not.toMatch(/OpenStreetMap|Google Play|tablet|offline|CID/);
  });
});

describe("módulo 24 (24c)", () => {
  it("o app de campo entra no 24: tablet sem internet, mapa e conflito disponíveis; fichas com coordenada, coletiva no tablet e distribuição em validação", () => {
    const m24 = catalog.modules.find((m) => m.id === "24")!;
    expect(m24.status).toBe("validating");
    expect(m24.description).toMatch(/app de campo/);
    expect(m24.description).toMatch(/sem internet/);
    expect(m24.features.map((f) => f.id)).toEqual(Array.from({ length: 25 }, (_, i) => `F-24.${i + 1}`));

    // A sincronização do 24b já tem o app que a usa: deixa de esperar a próxima entrega.
    const sync = findFeature("f-24.17")!.feature;
    expect(sync.status).toBe("available");
    expect(sync.note).toBeUndefined();

    expect(catalog.surfaces.campo).toEqual({ label: "App de campo", text: "O agente usa no tablet, mesmo sem internet." });
    for (const n of [18, 19, 20, 21, 22]) {
      const f = findFeature(`f-24.${n}`)!.feature;
      expect(f.status).toBe("available");
      expect(f.note).toBeUndefined();
      expect(f.surfaces).toContain("campo");
    }
    expect(findFeature("f-24.20")?.feature.surfaces).toEqual([ "campo", "secretaria", "plataforma" ]);
    expect(findFeature("f-24.20")?.feature.description).toMatch(/OpenStreetMap/);
    expect(findFeature("f-24.22")?.feature.description).toMatch(/campo a campo/);

    const visit = findFeature("f-24.23")!.feature;
    expect(visit.status).toBe("validating");
    expect(visit.note).toMatch(/atividade coletiva/);
    const point = findFeature("f-24.24")!.feature;
    expect(point.status).toBe("validating");
    expect(point.surfaces).toEqual([ "bastidores" ]);
    expect(point.note).toMatch(/PEC real/);
    const store = findFeature("f-24.25")!.feature;
    expect(store.status).toBe("validating");
    expect(store.note).toMatch(/Google Play/);
    expect(store.note).toMatch(/tablet físico/);

    // A coordenada nunca é número na vitrine: o catálogo fala do ponto, não da posição.
    expect(JSON.stringify(m24.features.slice(17))).not.toMatch(/-?\d+[.,]\d{4,}/);
  });
});

describe("módulo 25", () => {
  it("entra no ciclo 2 depois do 24: digitação manual no Sinan, sinal sem surto, ficha em validação", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids.indexOf("25")).toBe(ids.indexOf("24") + 1);
    const m25 = catalog.modules.find((m) => m.id === "25")!;
    expect(m25.cycle).toBe(2);
    expect(m25.status).toBe("validating");
    expect(m25.name).toBe("Vigilância epidemiológica");
    expect(m25.features.map((f) => f.id)).toEqual(Array.from({ length: 8 }, (_, i) => `F-25.${i + 1}`));
    for (const id of [ "f-25.1", "f-25.2", "f-25.3", "f-25.4", "f-25.5", "f-25.6", "f-25.8" ]) {
      expect(findFeature(id)?.feature.status).toBe("available");
    }
    const outputs = findFeature("f-25.7")!.feature;
    expect(outputs.status).toBe("validating");
    expect(outputs.note).toMatch(/Sinan/);
    expect(findFeature("f-25.1")?.feature.surfaces).toEqual([ "plataforma", "secretaria" ]);
    expect(findFeature("f-25.3")?.feature.surfaces).toEqual([ "bastidores" ]);
    expect(findFeature("f-25.2")?.feature.description).toMatch(/não impede/);
    expect(findFeature("f-25.5")?.feature.description).toMatch(/à mão/);
    expect(findFeature("f-25.8")?.feature.description).toMatch(/sinal/);
    expect(findFeature("f-25.8")?.feature.description).toMatch(/pelo menos 5 casos/);
    const text = JSON.stringify(m25);
    expect(text).not.toMatch(/surto|vacina|automaticamente|envia(m)? ao Sinan/i);
  });
});

describe("módulo 26a", () => {
  it("entra no ciclo 2 depois do 25: sem SISREG automático, sem posição para o cidadão, convivência em validação", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids.indexOf("26a")).toBe(ids.indexOf("25") + 1);
    expect(ids.indexOf("26c")).toBe(ids.indexOf("26a") + 1);
    const m26 = catalog.modules.find((m) => m.id === "26a")!;
    expect(m26.cycle).toBe(2);
    expect(m26.status).toBe("validating");
    expect(m26.name).toBe("Regulação municipal");
    expect(m26.label).toBeUndefined();
    expect(m26.features.map((f) => f.id)).toEqual(Array.from({ length: 7 }, (_, i) => `F-26.${i + 1}`));
    for (const id of [ "f-26.1", "f-26.2", "f-26.3", "f-26.4", "f-26.5", "f-26.7" ]) {
      expect(findFeature(id)?.feature.status).toBe("available");
    }
    const state = findFeature("f-26.6")!.feature;
    expect(state.status).toBe("validating");
    expect(state.note).toMatch(/sistema do estado/);
    expect(findFeature("f-26.1")?.feature.surfaces).toEqual([ "plataforma", "secretaria" ]);
    expect(findFeature("f-26.7")?.feature.surfaces).toEqual([ "cidadao" ]);
    expect(findFeature("f-26.2")?.feature.description).toMatch(/não impede/);
    expect(findFeature("f-26.3")?.feature.description).toMatch(/motivo/);
    expect(findFeature("f-26.4")?.feature.description).toMatch(/saldo/);
    expect(findFeature("f-26.6")?.feature.description).toMatch(/à mão/);
    expect(findFeature("f-26.7")?.feature.description).toMatch(/nunca a posição/);
    const text = JSON.stringify(m26);
    expect(text).not.toMatch(/automaticamente|envia(m)? ao (SISREG|estado)|integra(do|ção) com o SISREG|teto|APAC|OCI|RNDS|MIRA/i);
  });
});

describe("módulo 27a", () => {
  it("entra no ciclo 2 depois do 26c: sem BNAFAR nem SNGPC, saldo nunca negativo, receita vencida não dispensa", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids.indexOf("27a")).toBe(ids.indexOf("26c") + 1);
    expect(ids.indexOf("27b")).toBe(ids.indexOf("27a") + 1);
    const m27 = catalog.modules.find((m) => m.id === "27a")!;
    expect(m27.cycle).toBe(2);
    expect(m27.status).toBe("validating");
    expect(m27.name).toBe("Farmácia e almoxarifado");
    expect(m27.label).toBeUndefined();
    expect(m27.features.map((f) => f.id)).toEqual(Array.from({ length: 7 }, (_, i) => `F-27.${i + 1}`));
    for (const n of [1, 2, 3, 4, 5, 7]) expect(findFeature(`f-27.${n}`)?.feature.status).toBe("available");
    const controlled = findFeature("f-27.6")!.feature;
    expect(controlled.status).toBe("validating");
    expect(controlled.note).toMatch(/SNCR/);
    expect(findFeature("f-27.1")?.feature.surfaces).toEqual([ "plataforma", "secretaria" ]);
    for (let i = 2; i <= 7; i++) expect(findFeature(`f-27.${i}`)?.feature.surfaces).toEqual([ "secretaria" ]);
    expect(findFeature("f-27.2")?.feature.description).toMatch(/embalagem/);
    expect(findFeature("f-27.3")?.feature.description).toMatch(/em trânsito/);
    expect(findFeature("f-27.4")?.feature.description).toMatch(/nunca fica negativo/);
    expect(findFeature("f-27.4")?.feature.description).toMatch(/10%/);
    expect(findFeature("f-27.5")?.feature.description).toMatch(/cancelada ou vencida/);
    expect(findFeature("f-27.5")?.feature.description).toMatch(/vence primeiro/);
    expect(findFeature("f-27.6")?.feature.description).toMatch(/RDC 471\/2021/);
    expect(findFeature("f-27.6")?.feature.description).toMatch(/só o farmacêutico/);
    expect(findFeature("f-27.7")?.feature.description).toMatch(/90 dias/);
    const text = JSON.stringify(m27);
    expect(text).not.toMatch(/BNAFAR|H[óo]rus|SNGPC|Farm[áa]cia Popular|licita|empenho|compras? |automaticamente|disponibilidade para o cidad/i);
  });
});

describe("módulo 28", () => {
  it("entra no ciclo 2 depois do 27c: ficha do e-SUS e metas em validação, nada do que ficou fora da entrega", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids.indexOf("28")).toBe(ids.indexOf("27c") + 1);
    expect(ids.indexOf("29")).toBe(ids.indexOf("28") + 1);
    const m28 = catalog.modules.find((m) => m.id === "28")!;
    expect(m28.cycle).toBe(2);
    expect(m28.status).toBe("validating");
    expect(m28.name).toBe("Saúde bucal");
    expect(m28.label).toBeUndefined();
    expect(m28.features.map((f) => f.id)).toEqual(Array.from({ length: 8 }, (_, i) => `F-28.${i + 1}`));
    for (const n of [1, 3, 4, 5, 6, 7]) expect(findFeature(`f-28.${n}`)?.feature.status).toBe("available");
    for (const n of [2, 8]) {
      expect(findFeature(`f-28.${n}`)?.feature.status).toBe("validating");
      expect(findFeature(`f-28.${n}`)?.feature.note).toMatch(/antes do go-live/);
    }
    expect(findFeature("f-28.1")?.feature.surfaces).toEqual([ "plataforma", "secretaria" ]);
    expect(findFeature("f-28.2")?.feature.surfaces).toEqual([ "secretaria", "cidadao" ]);
    for (const n of [3, 4, 5, 6, 7, 8]) expect(findFeature(`f-28.${n}`)?.feature.surfaces).toEqual([ "secretaria" ]);
    expect(findFeature("f-28.2")?.feature.description).toMatch(/sem encaminhamento, documento ou plano/);
    expect(findFeature("f-28.4")?.feature.description).toMatch(/tratamento concluído/);
    expect(findFeature("f-28.5")?.feature.description).toMatch(/completo ao finalizar/);
    expect(findFeature("f-28.6")?.feature.description).toMatch(/moldagem, enviada, recebida e instalada/);
    expect(findFeature("f-28.7")?.feature.description).toMatch(/CID-10 ou CIAP-2/);
    expect(findFeature("f-19.20")?.feature.description).not.toMatch(/ainda não está disponível/);
    const text = JSON.stringify(m28);
    expect(text).not.toMatch(/BPA|radiogr|ortodon|implant|escova|coletiv|Sesb|B3|B4|B5|B6|automaticamente ao SIAPS/i);
  });
});

describe("módulo 29", () => {
  it("entra no ciclo 2 depois do 28: envio à RNDS e calendário em validação, nada do que ficou fora da entrega", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids.indexOf("29")).toBe(ids.indexOf("28") + 1);
    expect(ids.indexOf("30")).toBe(ids.indexOf("29") + 1);
    const m29 = catalog.modules.find((m) => m.id === "29")!;
    expect(m29.cycle).toBe(2);
    expect(m29.status).toBe("validating");
    expect(m29.name).toBe("Sala de vacina");
    expect(m29.label).toBeUndefined();
    expect(m29.features.map((f) => f.id)).toEqual(Array.from({ length: 8 }, (_, i) => `F-29.${i + 1}`));
    for (const n of [1, 3, 5, 6, 7, 8]) expect(findFeature(`f-29.${n}`)?.feature.status).toBe("available");
    for (const n of [2, 4]) {
      expect(findFeature(`f-29.${n}`)?.feature.status).toBe("validating");
      expect(findFeature(`f-29.${n}`)?.feature.note).toMatch(/antes do go-live/);
    }
    expect(findFeature("f-29.2")?.feature.note).toMatch(/enfermagem/);
    expect(findFeature("f-29.4")?.feature.note).toMatch(/homologação da RNDS/);
    expect(findFeature("f-29.1")?.feature.surfaces).toEqual([ "plataforma", "secretaria" ]);
    expect(findFeature("f-29.7")?.feature.surfaces).toEqual([ "secretaria", "cidadao" ]);
    for (const n of [2, 3, 4, 5, 6, 8]) expect(findFeature(`f-29.${n}`)?.feature.surfaces).toEqual([ "secretaria" ]);
    expect(findFeature("f-29.2")?.feature.description).toMatch(/não conferida/);
    expect(findFeature("f-29.3")?.feature.description).toMatch(/cancelamento com motivo/);
    expect(findFeature("f-29.4")?.feature.description).toMatch(/24 horas/);
    expect(findFeature("f-29.5")?.feature.description).toMatch(/perda técnica/);
    expect(findFeature("f-29.6")?.feature.description).toMatch(/\+2 a \+8 °C/);
    expect(findFeature("f-23.4")?.feature.description).toMatch(/sala de vacina/);
    expect(findFeature("f-23.6")?.feature.description).toMatch(/sala de vacina/);
    const text = JSON.stringify(m29);
    expect(text).not.toMatch(/SIES|SIPNI|e-SUS Notifica|offline|sem internet|sensor|histórico nacional|agendamento/i);
  });
});

describe("módulo 30", () => {
  it("entra no ciclo 2 depois do 29: dinheiro e BPA do TFD em validação, nada do que ficou fora da entrega", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids.indexOf("30")).toBe(ids.indexOf("29") + 1);
    expect(ids.indexOf("31")).toBe(ids.indexOf("30") + 1);
    const m30 = catalog.modules.find((m) => m.id === "30")!;
    expect(m30.cycle).toBe(2);
    expect(m30.status).toBe("validating");
    expect(m30.name).toBe("Transporte sanitário e TFD");
    expect(m30.features.map((f) => f.id)).toEqual(Array.from({ length: 8 }, (_, i) => `F-30.${i + 1}`));
    for (const n of [1, 2, 3, 4, 5, 8]) expect(findFeature(`f-30.${n}`)?.feature.status).toBe("available");
    for (const n of [6, 7]) {
      expect(findFeature(`f-30.${n}`)?.feature.status).toBe("validating");
      expect(findFeature(`f-30.${n}`)?.feature.note).toMatch(/antes do go-live/);
    }
    expect(findFeature("f-30.1")?.feature.surfaces).toEqual([ "plataforma", "secretaria" ]);
    expect(findFeature("f-30.8")?.feature.surfaces).toEqual([ "secretaria", "cidadao" ]);
    for (const n of [2, 3, 4, 5, 6, 7]) expect(findFeature(`f-30.${n}`)?.feature.surfaces).toEqual([ "secretaria" ]);
    expect(findFeature("f-30.2")?.feature.description).toMatch(/sem CPF/);
    expect(findFeature("f-30.4")?.feature.description).toMatch(/segundo fator/);
    expect(findFeature("f-30.5")?.feature.description).toMatch(/região metropolitana/);
    expect(findFeature("f-30.8")?.feature.description).toMatch(/sem destino nem procedimento/);
    const text = JSON.stringify(m30);
    expect(text).not.toMatch(/GPS|offline|sem internet|aplicativo|rastreamento|tempo real/i);
  });
});

describe("módulo 31", () => {
  it("entra no ciclo 2 depois do 30: leitos e RAAS em validação, sem nada do CAPS para o cidadão", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids.indexOf("31")).toBe(ids.indexOf("30") + 1);
    expect(ids.indexOf("32")).toBe(ids.indexOf("31") + 1);
    const m31 = catalog.modules.find((m) => m.id === "31")!;
    expect(m31.cycle).toBe(2);
    expect(m31.status).toBe("validating");
    expect(m31.name).toBe("Atenção psicossocial (CAPS)");
    expect(m31.features.map((f) => f.id)).toEqual(Array.from({ length: 8 }, (_, i) => `F-31.${i + 1}`));
    for (const n of [1, 2, 3, 4, 7, 8]) expect(findFeature(`f-31.${n}`)?.feature.status).toBe("available");
    for (const n of [5, 6]) {
      expect(findFeature(`f-31.${n}`)?.feature.status).toBe("validating");
      expect(findFeature(`f-31.${n}`)?.feature.note).toMatch(/antes do go-live/);
    }
    expect(findFeature("f-31.1")?.feature.surfaces).toEqual([ "plataforma", "secretaria" ]);
    for (const n of [2, 3, 4, 5, 6, 7, 8]) expect(findFeature(`f-31.${n}`)?.feature.surfaces).toEqual([ "secretaria" ]);
    expect(m31.features.some((f) => f.surfaces.includes("cidadao"))).toBe(false);
    expect(findFeature("f-31.7")?.feature.description).toMatch(/sem o nome da unidade/);
    expect(findFeature("f-31.8")?.feature.description).toMatch(/portal do cidadão/);
    const text = JSON.stringify(m31);
    expect(text).not.toMatch(/residência terapêutica como|internação psiquiátrica|comunidade terapêutica|atenção domiciliar|offline/i);
  });
});

describe("módulo 32", () => {
  it("entra no ciclo 2 depois do 31, inteiro (32a e 32b): protocolo, BPA, observação e checagem em validação, sem nome na TV", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids).not.toContain("32a");
    expect(ids.indexOf("32")).toBe(ids.indexOf("31") + 1);
    const m = catalog.modules.find((x) => x.id === "32")!;
    expect(m.cycle).toBe(2);
    expect(m.status).toBe("validating");
    expect(m.name).toBe("Urgência (UPA)");
    expect(m.features.map((f) => f.id)).toEqual(Array.from({ length: 8 }, (_, i) => `F-32.${i + 1}`));
    for (const n of [2, 3, 4, 5]) expect(findFeature(`f-32.${n}`)?.feature.status).toBe("available");
    for (const n of [1, 6, 7, 8]) {
      expect(findFeature(`f-32.${n}`)?.feature.status).toBe("validating");
      expect(findFeature(`f-32.${n}`)?.feature.note).toMatch(/antes do go-live/);
    }
    expect(findFeature("f-32.1")?.feature.surfaces).toEqual([ "plataforma", "secretaria" ]);
    expect(findFeature("f-32.5")?.feature.description).toMatch(/sem nome nem queixa/);
    expect(findFeature("f-32.6")?.feature.description).toMatch(/sem cor, CID, queixa nem médico/);
    expect(findFeature("f-32.7")?.feature.description).toMatch(/24 horas/);
    expect(findFeature("f-32.8")?.feature.surfaces).toEqual([ "plataforma", "secretaria" ]);
    expect(findFeature("f-32.8")?.feature.description).toMatch(/lote que vence primeiro/);
    expect(JSON.stringify(m)).not.toMatch(/Manchester|SAMU|pronto-socorro/i);
  });
});

describe("módulo 33", () => {
  it("entra no ciclo 2 depois do 32: prazos, anônima e avisos em validação, sem identidade no encaminhamento", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids.indexOf("33")).toBe(ids.indexOf("32") + 1);
    const m = catalog.modules.find((x) => x.id === "33")!;
    expect(m.cycle).toBe(2);
    expect(m.status).toBe("validating");
    expect(m.name).toBe("Ouvidoria");
    expect(m.features.map((f) => f.id)).toEqual(Array.from({ length: 9 }, (_, i) => `F-33.${i + 1}`));
    for (const n of [2, 4, 5, 7, 9]) expect(findFeature(`f-33.${n}`)?.feature.status).toBe("available");
    for (const n of [1, 3, 6, 8]) {
      expect(findFeature(`f-33.${n}`)?.feature.status).toBe("validating");
      expect(findFeature(`f-33.${n}`)?.feature.note).toMatch(/antes do go-live/);
    }
    expect(findFeature("f-33.1")?.feature.surfaces).toEqual([ "plataforma", "secretaria" ]);
    expect(findFeature("f-33.5")?.feature.description).toMatch(/nunca o texto original nem a identidade/);
    expect(findFeature("f-33.9")?.feature.description).toMatch(/"oculto"/);
    expect(JSON.stringify(m)).not.toMatch(/Fala\.BR|< 5/);
  });
});

describe("módulo 35a", () => {
  it("entra no ciclo 2 depois do 33: endemias com o boletim em validação até o PEC real", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids.indexOf("35a")).toBe(ids.indexOf("33") + 1);
    const m = catalog.modules.find((x) => x.id === "35a")!;
    expect(m.cycle).toBe(2);
    expect(m.status).toBe("validating");
    expect(m.name).toBe("Endemias e controle vetorial");
    expect(m.features.map((f) => f.id)).toEqual(Array.from({ length: 10 }, (_, i) => `F-35.${i + 1}`));
    for (const n of [1, 3, 4, 5, 6, 7, 8, 9, 10]) expect(findFeature(`f-35.${n}`)?.feature.status).toBe("available");
    expect(findFeature("f-35.2")?.feature.status).toBe("validating");
    expect(findFeature("f-35.2")?.feature.note).toMatch(/PEC real/);
    expect(findFeature("f-35.1")?.feature.surfaces).toEqual(["plataforma", "secretaria"]);
    expect(findFeature("f-35.3")?.feature.description).toMatch(/não recusa a visita/);
    expect(findFeature("f-35.7")?.feature.description).toMatch(/nunca mostram nome nem endereço do paciente/);
    expect(findFeature("f-35.10")?.feature.surfaces).toEqual(["campo"]);
    expect(JSON.stringify(m)).not.toMatch(/zoonose|Conta Ovos/i);
  });
});

describe("módulo 35b", () => {
  it("entra no ciclo 2 depois do 35a: zoonoses com a planilha da campanha em validação", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids.indexOf("35b")).toBe(ids.indexOf("35a") + 1);
    expect(ids.indexOf("iu")).toBe(ids.indexOf("35b") + 1);
    const m = catalog.modules.find((x) => x.id === "35b")!;
    expect(m.cycle).toBe(2);
    expect(m.status).toBe("validating");
    expect(m.name).toBe("Centro de zoonoses");
    expect(m.features.map((f) => f.id)).toEqual(Array.from({ length: 8 }, (_, i) => `F-35.${i + 11}`));
    for (const n of [11, 13, 14, 15, 16, 17, 18]) expect(findFeature(`f-35.${n}`)?.feature.status).toBe("available");
    expect(findFeature("f-35.12")?.feature.status).toBe("validating");
    expect(findFeature("f-35.12")?.feature.note).toMatch(/planilha estadual/);
    expect(findFeature("f-35.13")?.feature.surfaces).toEqual(["cidadao", "secretaria"]);
    expect(findFeature("f-35.14")?.feature.description).toMatch(/nunca o paciente/);
    expect(findFeature("f-35.16")?.feature.description).toMatch(/só é registrada pelo médico veterinário/);
    expect(findFeature("f-35.18")?.feature.surfaces).toEqual(["campo"]);
    expect(catalog.meta.cycles.find((c) => c.id === 2)?.modules).toBe("15 a 33, 35a, 35b e interface");
  });
});

describe("módulo 27b", () => {
  it("entra no ciclo 2 depois do 27a: envio à BNAFAR em validação até a homologação real", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids.indexOf("27b")).toBe(ids.indexOf("27a") + 1);
    expect(ids.indexOf("27c")).toBe(ids.indexOf("27b") + 1);
    const m = catalog.modules.find((x) => x.id === "27b")!;
    expect(m.cycle).toBe(2);
    expect(m.status).toBe("validating");
    expect(m.name).toBe("Envio à BNAFAR e saldo inicial");
    expect(m.features.map((f) => f.id)).toEqual(Array.from({ length: 6 }, (_, i) => `F-27.${i + 8}`));
    for (const n of [8, 11, 12]) {
      expect(findFeature(`f-27.${n}`)?.feature.status).toBe("validating");
      expect(findFeature(`f-27.${n}`)?.feature.note).toMatch(/SI-BNAFAR simulado/);
    }
    expect(findFeature("f-27.9")?.feature.note).toMatch(/vacina/);
    for (const n of [10, 13]) expect(findFeature(`f-27.${n}`)?.feature.status).toBe("available");
    expect(findFeature("f-27.11")?.feature.surfaces).toEqual(["bastidores"]);
    expect(findFeature("f-27.11")?.feature.description).toMatch(/Nada de paciente/);
  });
});

describe("módulo 26c", () => {
  it("entra no ciclo 2 depois do 26a: envio à RNDS em validação até a homologação real, sem paciente na tela", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids.indexOf("26c")).toBe(ids.indexOf("26a") + 1);
    expect(ids.indexOf("27a")).toBe(ids.indexOf("26c") + 1);
    const m = catalog.modules.find((x) => x.id === "26c")!;
    expect(m.cycle).toBe(2);
    expect(m.status).toBe("validating");
    expect(m.name).toBe("Envio da regulação à RNDS");
    expect(m.features.map((f) => f.id)).toEqual(Array.from({ length: 5 }, (_, i) => `F-26.${i + 8}`));
    for (const n of [8, 10]) {
      expect(findFeature(`f-26.${n}`)?.feature.status).toBe("validating");
      expect(findFeature(`f-26.${n}`)?.feature.note).toMatch(/RNDS simulada/);
    }
    expect(findFeature("f-26.9")?.feature.status).toBe("validating");
    expect(findFeature("f-26.9")?.feature.note).toMatch(/validador oficial/);
    for (const n of [11, 12]) expect(findFeature(`f-26.${n}`)?.feature.status).toBe("available");
    expect(findFeature("f-26.8")?.feature.surfaces).toEqual(["plataforma", "secretaria"]);
    expect(findFeature("f-26.11")?.feature.description).toMatch(/não mostra o paciente/);
  });
});

describe("módulo 27c", () => {
  it("entra no ciclo 2 depois do 27b: insumos com cota, comodato e bolsa de estomia em validação até o SIGTAP", () => {
    const ids = catalog.modules.map((m) => m.id);
    expect(ids.indexOf("27c")).toBe(ids.indexOf("27b") + 1);
    expect(ids.indexOf("28")).toBe(ids.indexOf("27c") + 1);
    const m = catalog.modules.find((x) => x.id === "27c")!;
    expect(m.cycle).toBe(2);
    expect(m.status).toBe("validating");
    expect(m.name).toBe("Insumos: diabetes e estomia");
    expect(m.features.map((f) => f.id)).toEqual(Array.from({ length: 6 }, (_, i) => `F-27.${i + 14}`));
    for (const n of [15, 16, 17, 19]) expect(findFeature(`f-27.${n}`)?.feature.status).toBe("available");
    expect(findFeature("f-27.14")?.feature.status).toBe("validating");
    expect(findFeature("f-27.14")?.feature.note).toMatch(/catálogo de materiais/);
    expect(findFeature("f-27.18")?.feature.status).toBe("validating");
    expect(findFeature("f-27.18")?.feature.note).toMatch(/SIGTAP/);
    expect(findFeature("f-27.14")?.feature.surfaces).toEqual(["plataforma", "secretaria"]);
    expect(findFeature("f-27.16")?.feature.description).toMatch(/recusa o que passa da cota/);
    expect(findFeature("f-27.17")?.feature.description).toMatch(/não sai como consumo/);
    expect(JSON.stringify(m)).not.toMatch(/fralda|preservativo|Farm[áa]cia Popular|compras? |sensor/i);
  });
});
