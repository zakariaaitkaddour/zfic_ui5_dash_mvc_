sap.ui.define([
  "sap/ui/core/mvc/Controller"
], function (Controller) {
  "use strict";

  return Controller.extend(
    "zfic.dashboard.BaseController",
    {

      /**
       * Retourne le routeur principal de l'application.
       */
      getRouter: function () {
        return this.getOwnerComponent().getRouter();
      },

      /**
       * Retourne le modèle OData principal.
       */
      getODataModel: function () {
        return this.getOwnerComponent().getModel();
      },

      /**
       * Retourne à la page d'accueil.
       */
      onNavBack: function () {
        this.getRouter().navTo("home");
      },

      /**
       * Lit un EntitySet OData.
       *
       * @param {string} sPath Chemin OData, par exemple /AnomalySet
       * @param {sap.ui.model.Filter[]} aFilters Filtres OData facultatifs
       * @returns {Promise<Array>} Liste des résultats
       */
      readOData: function (sPath, aFilters) {
        var oModel = this.getODataModel();

        return new Promise(function (resolve, reject) {
          oModel.read(sPath, {
            filters: aFilters || [],

            success: function (oData) {
              resolve(oData.results || []);
            },

            error: function (oError) {
              reject(oError);
            }
          });
        });
      }

    }
  );
});