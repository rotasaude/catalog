import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "./App";
import { findFeature } from "./data/catalog";
import { ModuleAccordion } from "./components/ModuleAccordion";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>
  );
}

const moduleToggle = (name: RegExp) => screen.getByRole("button", { name });

beforeEach(() => {
  sessionStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

describe("lista de módulos", () => {
  it("mostra o cabeçalho e um bloco por módulo, todos fechados", () => {
    renderAt("/");
    expect(screen.getByRole("heading", { level: 1, name: "Funcionalidades do Rota Saúde" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Ciclo 1 · MVP",
      "Ciclo 2"
    ]);
    // 38 módulos numerados (com o 26a, o 26c, o 27a, o 27b, o 27c, o 35a e o 35b) + o grupo Interface.
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(39);
    expect(screen.queryAllByRole("link", { name: /Classificação previsível/ })).toHaveLength(0);
    expect(document.title).toBe("Funcionalidades Rota Saúde");
  });

  it("mostra status e contagem de cada módulo", () => {
    renderAt("/");
    const m10 = screen.getByRole("region", { name: /Profissionais/ });
    expect(within(m10).getByText("6 de 7 entregues")).toBeInTheDocument();
    expect(within(m10).getByText("Disponível e verificado")).toBeInTheDocument();
    const m13 = screen.getByRole("region", { name: /Acompanhamento/ });
    expect(within(m13).getByText("Disponível e verificado")).toBeInTheDocument();
    expect(within(m13).getByText("6 funcionalidades")).toBeInTheDocument();
    const m14 = screen.getByRole("region", { name: /Analytics/ });
    expect(within(m14).getByText("Disponível e verificado")).toBeInTheDocument();
    expect(within(m14).getByText("9 funcionalidades")).toBeInTheDocument();
    const m07 = screen.getByRole("region", { name: /LGPD/ });
    expect(within(m07).getByText("Disponível e verificado")).toBeInTheDocument();
    expect(within(m07).getByText("16 funcionalidades")).toBeInTheDocument();
    const m18 = screen.getByRole("region", { name: /Acolhimento/ });
    expect(within(m18).getByText("Disponível e verificado")).toBeInTheDocument();
    expect(within(m18).getByText("8 funcionalidades")).toBeInTheDocument();
    const m19 = screen.getByRole("region", { name: /Consulta e prontuário/ });
    expect(within(m19).getByText("Em validação")).toBeInTheDocument();
    expect(within(m19).getByText("29 funcionalidades")).toBeInTheDocument();
    const m20 = screen.getByRole("region", { name: /Linha do tempo do paciente/ });
    expect(within(m20).getByText("Em validação")).toBeInTheDocument();
    expect(within(m20).getByText("6 funcionalidades")).toBeInTheDocument();
    const m04 = screen.getByRole("region", { name: /Relatórios/ });
    expect(within(m04).getByText("7 funcionalidades")).toBeInTheDocument();
    expect(within(m04).getByText("Disponível e verificado")).toBeInTheDocument();
  });

  it("módulo sem funcionalidades definidas mostra aviso ao abrir", () => {
    const empty = { id: "99", cycle: 1, name: "Futuro", status: "planned", description: "Planejado: a definir.", features: [] };
    render(
      <MemoryRouter>
        <ModuleAccordion module={empty} open onToggle={() => {}} />
      </MemoryRouter>
    );
    expect(screen.getByText("Funcionalidades a definir")).toBeInTheDocument();
    expect(screen.getByText("As funcionalidades deste módulo ainda estão sendo definidas.")).toBeInTheDocument();
  });

  it("o rodapé resume o estado dos módulos", () => {
    renderAt("/");
    expect(screen.getByRole("contentinfo")).toHaveTextContent(
      "Os módulos 02 a 18 estão disponíveis e verificados; o 19, o 20, o 21, o 22, o 23, o 24, o 25, o 26a, o 26c, o 27a, o 27b, o 27c, o 28, o 29, o 30, o 31, o 32, o 33, o 35a e o 35b estão em validação."
    );
  });

  it("agrupa os módulos pelo ciclo", () => {
    renderAt("/");
    const c1 = screen.getByRole("region", { name: "Ciclo 1 · MVP" });
    const c2 = screen.getByRole("region", { name: "Ciclo 2" });
    expect(within(c1).getByText("módulos 01 a 14")).toBeInTheDocument();
    expect(within(c2).getByText("módulos 15 a 33, 35a, 35b e interface")).toBeInTheDocument();
    expect(within(c1).getByRole("region", { name: /Módulo 14/ })).toBeInTheDocument();
    expect(within(c2).getByRole("region", { name: /Módulo 15/ })).toBeInTheDocument();
    expect(within(c1).queryByRole("region", { name: /Módulo 15/ })).not.toBeInTheDocument();
  });

  it("abre e fecha um módulo", async () => {
    const user = userEvent.setup();
    renderAt("/");
    const toggle = moduleToggle(/Módulo 03/);
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("link", { name: /Classificação previsível/ })).toHaveLength(1);

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: /Classificação previsível/ })).not.toBeInTheDocument();
  });

  it("abre pelo teclado", async () => {
    const user = userEvent.setup();
    renderAt("/");
    moduleToggle(/Módulo 03/).focus();
    await user.keyboard("{Enter}");
    expect(moduleToggle(/Módulo 03/)).toHaveAttribute("aria-expanded", "true");
  });

  it("mostra o status do item quando difere do módulo", async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(moduleToggle(/Módulo 03/));
    const item = screen.getByRole("link", { name: /Perguntas adaptadas ao WhatsApp/ });
    expect(item).toHaveTextContent("Canal desativado");
    expect(screen.getByRole("link", { name: /Classificação por pontuação/ })).not.toHaveTextContent("Disponível");
  });

  it("marca os itens fora do ciclo dentro de um módulo disponível", async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(moduleToggle(/Profissionais/));
    expect(screen.getByRole("link", { name: /Alerta urgente/ })).toHaveTextContent("Planejado");
    expect(screen.getByRole("link", { name: /CNES/ })).not.toHaveTextContent("Planejado");
    expect(screen.getByRole("link", { name: /Turnos com data/ })).not.toHaveTextContent("Planejado");
  });
});

describe("página da funcionalidade", () => {
  it("mostra título, status, benefício, telas e move o foco para o h1", () => {
    renderAt("/funcionalidades/f-04.3");
    const h1 = screen.getByRole("heading", { level: 1, name: "Link seguro e temporário (30 dias)" });
    expect(h1).toHaveFocus();
    expect(screen.getByText("F-04.3")).toBeInTheDocument();
    expect(screen.getByText("Módulo 04 · Relatórios")).toBeInTheDocument();
    expect(screen.getByText("Disponível e verificado")).toBeInTheDocument();
    expect(screen.getByText(/Link desconhecido, adulterado/)).toBeInTheDocument();
    expect(screen.getByText("Tela do cidadão")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "O que faz" })).toBeInTheDocument();
    expect(screen.getByText(findFeature("f-04.3")!.feature.description)).toBeInTheDocument();
    expect(document.title).toBe("Link seguro e temporário (30 dias) · Rota Saúde");
  });

  it("mostra a nota e o aviso de sem tela quando surfaces está vazio", () => {
    renderAt("/funcionalidades/f-03.3");
    expect(screen.getByText("Ligada ao canal WhatsApp, desativado em 27/09/2026.")).toBeInTheDocument();
    expect(screen.getByText("Sem tela em uso: depende de um canal desativado.")).toBeInTheDocument();
  });

  it("navega entre anterior e próxima dentro do módulo", async () => {
    const user = userEvent.setup();
    renderAt("/funcionalidades/f-04.1");
    expect(screen.queryByRole("link", { name: /Anterior/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: /Próxima.*Relatório congelado/ }));
    expect(screen.getByRole("heading", { level: 1, name: /Relatório congelado/ })).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: /Anterior.*Geração automática/ }));
    expect(screen.getByRole("heading", { level: 1, name: /Geração automática/ })).toBeInTheDocument();
  });

  it("última do módulo não aponta para o módulo seguinte", () => {
    renderAt("/funcionalidades/f-04.7");
    expect(screen.queryByRole("link", { name: /Próxima/ })).not.toBeInTheDocument();
  });

  it("slug inválido mostra 'não encontrada' com link para a lista", async () => {
    const user = userEvent.setup();
    renderAt("/funcionalidades/f-99.9");
    expect(screen.getByRole("heading", { level: 1, name: "Funcionalidade não encontrada" })).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: /Todas as funcionalidades/ }));
    expect(screen.getByRole("heading", { level: 1, name: "Funcionalidades do Rota Saúde" })).toBeInTheDocument();
  });
});

describe("ida e volta", () => {
  it("volta da funcionalidade para a lista com o módulo aberto e rolado até a vista", async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(moduleToggle(/Relatórios/));
    await user.click(screen.getByRole("link", { name: /Tela do relatório para o cidadão/ }));
    expect(screen.getByRole("heading", { level: 1, name: "Tela do relatório para o cidadão" })).toBeInTheDocument();

    vi.mocked(Element.prototype.scrollIntoView).mockClear();
    await user.click(screen.getByRole("link", { name: /Todas as funcionalidades/ }));

    expect(moduleToggle(/Relatórios/)).toHaveAttribute("aria-expanded", "true");
    expect(moduleToggle(/Módulo 03/)).toHaveAttribute("aria-expanded", "false");
    await waitFor(() => expect(Element.prototype.scrollIntoView).toHaveBeenCalled());
  });

  it("chegando direto numa funcionalidade, a volta abre o módulo dela", async () => {
    const user = userEvent.setup();
    renderAt("/funcionalidades/f-08.2");
    await user.click(screen.getByRole("link", { name: /Todas as funcionalidades/ }));
    expect(moduleToggle(/Agendamento/)).toHaveAttribute("aria-expanded", "true");
  });
});

describe("grupo Interface e acessibilidade", () => {
  it("aparece no Ciclo 2 com rótulo próprio, sem 'Módulo iu'", () => {
    renderAt("/");
    const c2 = screen.getByRole("region", { name: "Ciclo 2" });
    expect(within(c2).getByRole("region", { name: /^Todas as telas Interface e acessibilidade/ })).toBeInTheDocument();
    expect(screen.queryByText(/Módulo iu/i)).not.toBeInTheDocument();
  });

  it("não entra na faixa de módulos do rodapé", () => {
    renderAt("/");
    expect(screen.getByRole("contentinfo")).not.toHaveTextContent(/iu/i);
  });

  it("a página do item mostra o rótulo do grupo", () => {
    renderAt("/funcionalidades/iu-1");
    expect(screen.getByText("Todas as telas · Interface e acessibilidade")).toBeInTheDocument();
  });

  it("a volta de um item do grupo abre o grupo", async () => {
    const user = userEvent.setup();
    renderAt("/funcionalidades/iu-1");
    await user.click(screen.getByRole("link", { name: /Todas as funcionalidades/ }));
    expect(moduleToggle(/Interface e acessibilidade/)).toHaveAttribute("aria-expanded", "true");
  });
});
