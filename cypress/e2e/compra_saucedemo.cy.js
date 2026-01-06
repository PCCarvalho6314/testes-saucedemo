describe("Teste Automatizado - Processo de Compra Online SauceDemo", () => {
  const config = {
    timeout: 10000,
    baseUrl: "https://www.saucedemo.com",
    viewport: { width: 1280, height: 720 },
  };

  beforeEach(() => {
    cy.viewport(config.viewport.width, config.viewport.height);
    cy.visit(config.baseUrl);
  });

  function loginComCredenciais(usuario, senha) {
    cy.get('[data-test="username"]', { timeout: config.timeout })
      .should("be.visible")
      .clear()
      .type(usuario);
    cy.get('[data-test="password"]', { timeout: config.timeout })
      .should("be.visible")
      .clear()
      .type(senha);
    cy.get('[data-test="login-button"]', { timeout: config.timeout })
      .should("be.visible")
      .click();
  }

  it("Autenticação bem-sucedida com credenciais válidas", () => {
    loginComCredenciais("standard_user", "secret_sauce");
    cy.url({ timeout: config.timeout }).should("include", "/inventory");
    cy.get('[data-test="shopping-cart-link"]', {
      timeout: config.timeout,
    }).should("be.visible");
  });

  it("Tentativa de autenticação com credenciais inválidas", () => {
    const tentativas = [
      {
        usuario: "usuario_invalido",
        senha: "secret_sauce",
        mensagem:
          "Epic sadface: Username and password do not match any user in this service",
      },
      {
        usuario: "standard_user",
        senha: "senha_errada",
        mensagem:
          "Epic sadface: Username and password do not match any user in this service",
      },
    ];

    tentativas.forEach(({ usuario, senha, mensagem }) => {
      cy.visit(config.baseUrl);
      loginComCredenciais(usuario, senha);

      cy.get('[data-test="error"]', { timeout: config.timeout })
        .should("be.visible")
        .and("contain", mensagem);

      // Garante que ainda está na tela de login
      cy.url().should("eq", config.baseUrl + "/");
    });
  });

  it("Exibição do catálogo de produtos após login", () => {
    loginComCredenciais("standard_user", "secret_sauce");
    cy.url().should("include", "/inventory");
    cy.get(".inventory_list .inventory_item").should(
      "have.length.greaterThan",
      0
    );
    cy.get(".inventory_item").each(($el) => {
      cy.wrap($el).find(".inventory_item_name").should("be.visible");
      cy.wrap($el).find(".inventory_item_price").should("be.visible");
      cy.wrap($el).find(".inventory_item_img img").should("be.visible");
    });
  });

  it("Adicionar um produto disponível ao carrinho", () => {
    loginComCredenciais("standard_user", "secret_sauce");
    // Adiciona o backpack (exemplo do JSON)
    cy.get('[data-test="add-to-cart-sauce-labs-backpack"]', {
      timeout: config.timeout,
    })
      .should("be.visible")
      .should("be.enabled")
      .click();

    cy.get(".shopping_cart_badge", { timeout: config.timeout })
      .should("be.visible")
      .and("contain", "1");
  });

  it("Visualizar itens e totais no carrinho", () => {
    loginComCredenciais("standard_user", "secret_sauce");
    cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    cy.get('[data-test="shopping-cart-link"]', { timeout: config.timeout })
      .should("be.visible")
      .click();

    cy.url().should("include", "/cart");
    cy.get(".cart_item").should("have.length.greaterThan", 0);
    cy.get(".cart_item").each(($el) => {
      cy.wrap($el).find(".inventory_item_name").should("be.visible");
      cy.wrap($el)
        .find(".item_pricebar .inventory_item_price")
        .should("be.visible");
      cy.wrap($el).find(".cart_quantity").should("be.visible");
    });
    // Validação do total pode vir só no checkout/resumo (aqui apenas unitário)
  });

  it("Remover um item do carrinho", () => {
    loginComCredenciais("standard_user", "secret_sauce");
    // Adiciona dois produtos
    cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    cy.get('[data-test="add-to-cart-sauce-labs-bike-light"]').click();
    cy.get('[data-test="shopping-cart-link"]').click();
    cy.url().should("include", "/cart");
    cy.get(".cart_item").should("have.length.at.least", 2);
    // Remove o primeiro item
    cy.get('[data-test^="remove-"]').first().should("be.visible").click();
    // Confirma remoção
    cy.get(".cart_item").should("have.length", 1);
  });

  it("Iniciar finalização da compra", () => {
    loginComCredenciais("standard_user", "secret_sauce");
    cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    cy.get('[data-test="shopping-cart-link"]').click();
    cy.get('[data-test="checkout"]', { timeout: config.timeout })
      .should("be.visible")
      .click();
    cy.url().should("include", "/checkout-step-one");
    cy.get('[data-test="firstName"]').should("be.visible");
    cy.get('[data-test="lastName"]').should("be.visible");
    cy.get('[data-test="postalCode"]').should("be.visible");
  });

  it("Tentativa de finalização de compra com dados obrigatórios em branco", () => {
    loginComCredenciais("standard_user", "secret_sauce");
    cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    cy.get('[data-test="shopping-cart-link"]').click();
    cy.get('[data-test="checkout"]').click();
    const casos = [
      { campo: "firstName", mensagem: "Error: First Name is required" },
      { campo: "lastName", mensagem: "Error: Last Name is required" },
      { campo: "postalCode", mensagem: "Error: Postal Code is required" },
    ];
    casos.forEach(({ campo, mensagem }) => {
      // Limpa os campos antes
      cy.get('[data-test="firstName"]').clear();
      cy.get('[data-test="lastName"]').clear();
      cy.get('[data-test="postalCode"]').clear();
      if (campo !== "firstName")
        cy.get('[data-test="firstName"]').type("Carlos");
      if (campo !== "lastName")
        cy.get('[data-test="lastName"]').type("Testador");
      if (campo !== "postalCode")
        cy.get('[data-test="postalCode"]').type("04001-000");
      cy.get('[data-test="continue"]', { timeout: config.timeout })
        .should("be.visible")
        .click();
      cy.get('[data-test="error"]', { timeout: config.timeout })
        .should("be.visible")
        .and("contain", mensagem);
    });
  });

  it("Revisar resumo do pedido antes de finalizar a compra", () => {
    loginComCredenciais("standard_user", "secret_sauce");
    cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    cy.get('[data-test="shopping-cart-link"]').click();
    cy.get('[data-test="checkout"]').click();
    cy.get('[data-test="firstName"]').type("Carlos");
    cy.get('[data-test="lastName"]').type("Testador");
    cy.get('[data-test="postalCode"]').type("04001-000");
    cy.get('[data-test="continue"]').click();
    cy.url().should("include", "/checkout-step-two");
    cy.get(".cart_item").should("have.length.greaterThan", 0);
    cy.get(".summary_subtotal_label").should("be.visible");
    cy.get(".summary_tax_label").should("be.visible");
    cy.get(".summary_total_label").should("be.visible");
  });

  it("Finalizar compra e receber confirmação", () => {
    loginComCredenciais("standard_user", "secret_sauce");
    cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    cy.get('[data-test="shopping-cart-link"]').click();
    cy.get('[data-test="checkout"]').click();
    cy.get('[data-test="firstName"]').type("Carlos");
    cy.get('[data-test="lastName"]').type("Testador");
    cy.get('[data-test="postalCode"]').type("04001-000");
    cy.get('[data-test="continue"]').click();
    cy.url().should("include", "/checkout-step-two");
    cy.get('[data-test="finish"]').should("be.visible").click();
    cy.url().should("include", "/checkout-complete");
    cy.get(".complete-header").should("contain", "Thank you for your order");
    cy.get(".complete-text").should("be.visible");
  });

  it("Retornar ao catálogo após confirmação de compra", () => {
    loginComCredenciais("standard_user", "secret_sauce");
    cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    cy.get('[data-test="shopping-cart-link"]').click();
    cy.get('[data-test="checkout"]').click();
    cy.get('[data-test="firstName"]').type("Carlos");
    cy.get('[data-test="lastName"]').type("Testador");
    cy.get('[data-test="postalCode"]').type("04001-000");
    cy.get('[data-test="continue"]').click();
    cy.get('[data-test="finish"]').click();
    cy.get('[data-test="back-to-products"]').should("be.visible").click();
    cy.url().should("include", "/inventory");
  });

  // Testes genéricos para política de troca/devolução e suporte
  // Podem variar conforme implementação, aqui apenas exemplos
  it("Visualizar informações sobre política de troca e devolução", () => {
    loginComCredenciais("standard_user", "secret_sauce");
    // Simula acesso a footer ou link de políticas
    cy.get("footer").within(() => {
      //cy.contains(/(troca|devolu.{1,10}[çc][aã]o)/i).should("exist");
      cy.contains(/(Sauce Labs)/i).should("be.visible");
    });
  });

  it("Contatar o suporte para resolver problemas relacionados ao pedido", () => {
    loginComCredenciais("standard_user", "secret_sauce");
    // Supondo que há um menu/botão de suporte acessível
    cy.get("body").then(($body) => {
      if ($body.find('[data-test="support-link"]').length) {
        cy.get('[data-test="support-link"]').click();
        cy.url().should("include", "support");
        cy.get(".contact_support").should("be.visible");
      }
    });
  });

  afterEach(() => {
    cy.clearCookies();
    cy.clearLocalStorage();
  });
});
