sap.ui.define([], function () {
  "use strict";

  /**
   * Convertit une valeur en nombre.
   *
   * @param {*} vValue Valeur à convertir
   * @returns {number} Nombre valide
   */
  function toNumber(vValue) {
    var nValue = Number(vValue || 0);

    if (isNaN(nValue)) {
      return 0;
    }

    return nValue;
  }

  return {

    /**
     * Formate un montant en euros.
     */
    money: function (vValue) {
      return toNumber(vValue).toLocaleString(
        "fr-FR",
        {
          style: "currency",
          currency: "EUR",
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        }
      );
    },

    /**
     * Formate un nombre avec une décimale.
     * Le symbole % est ajouté dans la vue XML.
     */
    percentNumber: function (vValue) {
      return toNumber(vValue).toLocaleString(
        "fr-FR",
        {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1
        }
      );
    },

    /**
     * Retourne la couleur SAPUI5 associée à la gravité.
     *
     * C = Critique
     * M = Majeure
     * I = Mineure ou informative
     */
    gravityState: function (sGravity) {
      switch (sGravity) {

        case "C":
          return "Error";

        case "M":
          return "Warning";

        case "I":
          return "Information";

        default:
          return "None";
      }
    },

    /**
     * Retourne la couleur SAPUI5 associée au statut.
     */
    statusState: function (sStatus) {
      switch (sStatus) {

        case "NEW":
          return "Warning";

        case "IN_PROGRESS":
          return "Information";

        case "PENDING":
        case "PENDING_REVIEW":
          return "Warning";

        case "RESOLVED":
        case "CLOSED":
          return "Success";

        default:
          return "None";
      }
    },

    /**
     * Active le bouton Prendre uniquement pour NEW.
     */
    canTake: function (sStatus) {
      return sStatus === "NEW";
    },

    /**
     * Active le bouton Attente uniquement pour IN_PROGRESS.
     */
    canPending: function (sStatus) {
      return sStatus === "IN_PROGRESS";
    },

    /**
     * Active le bouton Résoudre pour les statuts autorisés.
     */
    canResolve: function (sStatus) {
      return sStatus === "IN_PROGRESS" ||
        sStatus === "PENDING" ||
        sStatus === "PENDING_REVIEW";
    },

    /**
     * Active le bouton Clôturer uniquement pour RESOLVED.
     */
    canClose: function (sStatus) {
      return sStatus === "RESOLVED";
    },

    /**
     * Traduit les codes techniques d'audit.
     */
    auditActionText: function (sAction) {
      var mActionTexts = {
        "STATUS_CHANGE": "Changement de statut",
        "ASSIGNMENT_CHANGE": "Changement d'affectation",
        "ANOMALY_CREATE": "Création d'anomalie",
        "KPI_RECALCULATE": "Recalcul des KPI"
      };

      return mActionTexts[sAction] || sAction || "";
    },

    /**
     * Formate un horodatage en date et heure françaises.
     */
    dateTime: function (vValue) {
      var oDate;

      if (!vValue) {
        return "";
      }

      if (vValue instanceof Date) {
        oDate = vValue;
      } else {
        oDate = new Date(vValue);
      }

      if (isNaN(oDate.getTime())) {
        return String(vValue);
      }

      return oDate.toLocaleString("fr-FR");
    }

  };
});