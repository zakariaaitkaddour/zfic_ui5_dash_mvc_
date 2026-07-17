sap.ui.define([
  "./BaseController"
], function (BaseController) {
  "use strict";

  return BaseController.extend(
    "zfic.dashboard.Home",
    {

      /**
       * Ouvre le dashboard Direction financière.
       */
      onOpenDaf: function () {
        this.getRouter().navTo("daf");
      },

      /**
       * Ouvre le dashboard Comptable.
       */
      onOpenComptable: function () {
        this.getRouter().navTo("comptable");
      },

      /**
       * Ouvre le dashboard Audit interne.
       */
      onOpenAuditeur: function () {
        this.getRouter().navTo("auditeur");
      }

    }
  );
});