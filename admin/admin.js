// Alvan Pinturas - funcionamento do painel administrativo

(function () {
  const banco = window.clienteSupabase;

  const telaLogin = document.getElementById("tela-login");
  const painel = document.getElementById("painel");
  const formularioLogin = document.getElementById("form-login");
  const botaoEntrar = document.getElementById("botao-entrar");
  const botaoSair = document.getElementById("botao-sair");
  const mensagemLogin = document.getElementById("mensagem-login");
  const mensagemPainel = document.getElementById("mensagem-painel");
  const lista = document.getElementById("lista-orcamentos");
  const contador = document.getElementById("contador");
  const usuarioLogado = document.getElementById("usuario-logado");
  const busca = document.getElementById("busca");
  const filtroStatus = document.getElementById("filtro-status");

  let orcamentos = [];
  let usuarioAtual = null;
  let canalTempoReal = null;

  if (!banco) {
    mensagemLogin.textContent = "Erro ao conectar com o sistema.";
    return;
  }

  function mensagem(elemento, texto, tipo) {
    elemento.textContent = texto;
    elemento.className = tipo ? "mensagem " + tipo : "mensagem";
  }

  function mostrarLogin() {
    telaLogin.hidden = false;
    painel.hidden = true;
  }

  function mostrarPainel() {
    telaLogin.hidden = true;
    painel.hidden = false;
  }

  async function verificarAdministrador(usuario) {
    const { data, error } = await banco
      .from("administradores")
      .select("user_id")
      .eq("user_id", usuario.id)
      .maybeSingle();

    if (error) throw error;

    return !!data;
  }

  async function carregarOrcamentos() {
    mensagem(mensagemPainel, "Carregando orçamentos...", "");

    const { data, error } = await banco
      .from("Orçamentos")
      .select("id, created_at, Nome, Telefone, Bairro, Email, Atendido")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });

    if (error) throw error;

    orcamentos = data || [];
    mostrarOrcamentos();
  }

  function mostrarOrcamentos() {
    lista.replaceChildren();

    const termo = busca.value.trim().toLowerCase();
    const status = filtroStatus.value;

    const filtrados = orcamentos.filter(function (item) {
      const texto = [
        item.Nome,
        item.Telefone,
        item.Bairro,
        item.Email
      ].join(" ").toLowerCase();

      const correspondeBusca = texto.includes(termo);

      const correspondeStatus =
        status === "todos" ||
        (status === "pendentes" && !item.Atendido) ||
        (status === "atendidos" && item.Atendido);

      return correspondeBusca && correspondeStatus;
    });

    contador.textContent =
      filtrados.length + " orçamento(s) encontrado(s).";

    if (filtrados.length === 0) {
      const vazio = document.createElement("p");
      vazio.className = "lista-vazia";
      vazio.textContent = "Nenhum orçamento encontrado.";
      lista.appendChild(vazio);
      return;
    }

    filtrados.forEach(criarCartao);
  }

  function criarCartao(item) {
    const cartao = document.createElement("article");
    cartao.className = "cartao-orcamento " +
      (item.Atendido ? "atendido" : "pendente");

    const cabecalho = document.createElement("div");
    cabecalho.className = "cartao-cabecalho";

    const nome = document.createElement("h3");
    nome.textContent = item.Nome || "Sem nome";

    const selo = document.createElement("span");
    selo.className = "selo";
    selo.textContent = item.Atendido ? "Atendido" : "Pendente";

    cabecalho.append(nome, selo);

    const dados = document.createElement("div");
    dados.className = "dados";

    adicionarDado(dados, "Telefone", item.Telefone);
    adicionarDado(dados, "Bairro", item.Bairro);
    adicionarDado(dados, "E-mail", item.Email);

    const data = document.createElement("p");
    const dataFormatada = item.created_at
      ? new Date(item.created_at).toLocaleString("pt-BR")
      : "Não informada";

    data.textContent = "Recebido em: " + dataFormatada;
    dados.appendChild(data);

    const acoes = document.createElement("div");
    acoes.className = "acoes";

    const whatsapp = document.createElement("a");
    whatsapp.className = "botao botao-principal";
    whatsapp.textContent = "WhatsApp";
    whatsapp.href =
      "https://wa.me/55" +
      String(item.Telefone || "").replace(/\D/g, "");
    whatsapp.target = "_blank";
    whatsapp.rel = "noopener noreferrer";

    const botaoStatus = document.createElement("button");
    botaoStatus.type = "button";
    botaoStatus.className = "botao botao-atender";
    botaoStatus.textContent = item.Atendido
      ? "Marcar como pendente"
      : "Marcar como atendido";

    botaoStatus.addEventListener("click", function () {
      alterarSituacao(item.id, !item.Atendido);
    });

    acoes.append(whatsapp, botaoStatus);
    cartao.append(cabecalho, dados, acoes);
    lista.appendChild(cartao);
  }

  function adicionarDado(container, titulo, valor) {
    const paragrafo = document.createElement("p");

    const rotulo = document.createElement("strong");
    rotulo.textContent = titulo;

    const texto = document.createElement("span");
    texto.textContent = valor || "Não informado";

    paragrafo.append(rotulo, texto);
    container.appendChild(paragrafo);
  }

  async function alterarSituacao(id, atendido) {
    mensagem(mensagemPainel, "Atualizando orçamento...", "");

    const { error } = await banco
      .from("Orçamentos")
      .update({ Atendido: atendido })
      .eq("id", id);

    if (error) {
      mensagem(mensagemPainel, "Não foi possível atualizar.", "erro");
      return;
    }

    mensagem(mensagemPainel, "Situação atualizada!", "sucesso");
    await carregarOrcamentos();
  }

  function ativarTempoReal() {
    if (canalTempoReal) {
      banco.removeChannel(canalTempoReal);
    }

    canalTempoReal = banco
      .channel("alteracoes-orcamentos")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "Orçamentos"
        },
        function () {
          carregarOrcamentos().catch(function () {
            mensagem(
              mensagemPainel,
              "Erro ao atualizar a lista.",
              "erro"
            );
          });
        }
      )
      .subscribe();
  }

  async function entrarNoPainel(usuario) {
    usuarioAtual = usuario;

    const administrador = await verificarAdministrador(usuario);

    if (!administrador) {
      await banco.auth.signOut();
      usuarioAtual = null;
      mostrarLogin();
      mensagem(
        mensagemLogin,
        "Este usuário não tem permissão para acessar o painel.",
        "erro"
      );
      return;
    }

    usuarioLogado.textContent = "Conectado: " + usuario.email;

    mostrarPainel();
    await carregarOrcamentos();
    ativarTempoReal();
  }

  formularioLogin.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    botaoEntrar.disabled = true;
    botaoEntrar.textContent = "Entrando...";
    mensagem(mensagemLogin, "", "");

    const email = document.getElementById("email").value.trim();
    const senha = document.getElementById("senha").value;

    try {
      const { data, error } = await banco.auth.signInWithPassword({
        email: email,
        password: senha
      });

      if (error) throw error;

      await entrarNoPainel(data.user);

    } catch (erro) {
      console.error(erro);
      mensagem(
        mensagemLogin,
        "Não foi possível entrar. Confira seu e-mail e senha.",
        "erro"
      );
    } finally {
      botaoEntrar.disabled = false;
      botaoEntrar.textContent = "Entrar";
    }
  });

  botaoSair.addEventListener("click", async function () {
    if (canalTempoReal) {
      await banco.removeChannel(canalTempoReal);
      canalTempoReal = null;
    }

    await banco.auth.signOut();
    usuarioAtual = null;
    orcamentos = [];
    mostrarLogin();
  });

  busca.addEventListener("input", mostrarOrcamentos);
  filtroStatus.addEventListener("change", mostrarOrcamentos);

  banco.auth.getSession().then(async function (resultado) {
    const usuario = resultado.data.session?.user;

    if (usuario) {
      try {
        await entrarNoPainel(usuario);
      } catch (erro) {
        console.error(erro);
        mensagem(
          mensagemLogin,
          "Não foi possível carregar o painel.",
          "erro"
        );
        mostrarLogin();
      }
    } else {
      mostrarLogin();
    }
  });

})();
