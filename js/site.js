// Alvan Pinturas - envio do formulário de orçamento
(function () {
  const formulario = document.getElementById("form-orcamento");
  if (!formulario) return;

  const botao = document.getElementById("botao-enviar");
  const mensagem = document.getElementById("mensagem-form");
  const textoBotao = botao.textContent;
  let enviando = false;

  function mostrarMensagem(texto, tipo) {
    mensagem.textContent = texto;
    mensagem.className = tipo ? "mensagem " + tipo : "mensagem";
  }

  function lerCampo(id) {
    return document.getElementById(id).value.trim();
  }

  formulario.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    // Impede envios duplicados
    if (enviando) return;

    // Proteção contra robôs: o campo oculto deve estar vazio
    if (lerCampo("site") !== "") {
      mostrarMensagem("Não foi possível enviar o pedido.", "erro");
      return;
    }

    const pedido = {
      Nome: lerCampo("nome"),
      Telefone: lerCampo("telefone"),
      Bairro: lerCampo("bairro"),
      Email: lerCampo("email")
    };

    if (!pedido.Nome || !pedido.Telefone || !pedido.Bairro || !pedido.Email) {
      mostrarMensagem("Preencha todos os campos.", "erro");
      return;
    }

    const digitos = pedido.Telefone.replace(/\D/g, "");
    if (digitos.length < 10 || digitos.length > 13) {
      mostrarMensagem("Informe o telefone com DDD. Exemplo: (68) 90000-0000.", "erro");
      return;
    }

    if (!window.clienteSupabase) {
      mostrarMensagem("Sistema indisponível. Fale conosco pelo WhatsApp.", "erro");
      return;
    }

    enviando = true;
    botao.disabled = true;
    botao.textContent = "Enviando...";
    mostrarMensagem("", "");

    try {
      // Sem .select(): o visitante pode enviar, mas não pode consultar
      const { error } = await window.clienteSupabase
        .from("Orçamentos")
        .insert([pedido]);

      if (error) throw error;

      formulario.reset();
      mostrarMensagem("Pedido enviado! Em breve entraremos em contato.", "sucesso");
    } catch (erro) {
      console.error("Erro ao enviar orçamento:", erro);
      mostrarMensagem("Não foi possível enviar. Tente novamente ou chame no WhatsApp.", "erro");
    } finally {
      enviando = false;
      botao.disabled = false;
      botao.textContent = textoBotao;
    }
  });
})();
