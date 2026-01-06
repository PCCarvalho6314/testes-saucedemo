const { defineConfig } = require("cypress");

module.exports = defineConfig({
  // Define quem vai gerar o relatório
  reporter: "cypress-mochawesome-reporter",

  e2e: {
    setupNodeEvents(on, config) {
      // Carrega o plugin do relatório
      require("cypress-mochawesome-reporter/plugin")(on);
    },
  },
});
