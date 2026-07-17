sap.ui.define([
  "./BaseController",
  "./formatter",
  "sap/ui/model/json/JSONModel",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator",
  "sap/m/MessageBox"
], function (
  BaseController,
  formatter,
  JSONModel,
  Filter,
  FilterOperator,
  MessageBox
) {
  "use strict";

  return BaseController.extend(
    "zfic.dashboard.Auditeur",
    {

      formatter: formatter,

      /**
       * Initialisation du dashboard Audit interne.
       */
      onInit: function () {

        var oAuditModel = new JSONModel({
          summary: {
            totalActions: 0,
            statusChanges: 0,
            assignmentChanges: 0,
            anomalyCreations: 0,
            reopenings: 0
          },

          rows: []
        });

        this.getView().setModel(
          oAuditModel,
          "audit"
        );

        this.getRouter()
          .getRoute("auditeur")
          .attachPatternMatched(
            this.onLoad,
            this
          );
      },

      /**
       * Ajoute un filtre seulement lorsque la valeur est renseignée.
       *
       * @param {Array} aFilters Liste des filtres
       * @param {string} sField Propriété OData
       * @param {string} sValue Valeur recherchée
       */
      addFilter: function (
        aFilters,
        sField,
        sValue
      ) {

        if (sValue) {
          aFilters.push(
            new Filter(
              sField,
              FilterOperator.EQ,
              sValue
            )
          );
        }
      },

      /**
       * Charge les données du journal d'audit.
       */
      onLoad: function () {

        var sUserName =
          (
            this.byId("auditUserName")
              .getValue() || ""
          ).trim();

        var sAction =
          this.byId("auditAction")
            .getSelectedKey();

        var sObjectKey =
          (
            this.byId("auditObjectKey")
              .getValue() || ""
          ).trim();

        var aFilters = [];

        this.addFilter(
          aFilters,
          "Uname",
          sUserName
        );

        this.addFilter(
          aFilters,
          "Action",
          sAction
        );

        this.addFilter(
          aFilters,
          "ObjectKey",
          sObjectKey
        );

        this.getView().setBusy(true);

        this.readOData(
          "/AuditSet",
          aFilters
        ).then(

          function (aRows) {

            this.prepareAuditRows(
              aRows
            );

            this.getView().setBusy(false);

          }.bind(this),

          function (oError) {

            this.getView().setBusy(false);

            MessageBox.error(
              "Impossible de charger le journal d'audit. " +
              "Vérifiez que l'EntitySet AuditSet existe dans le service OData."
            );

            if (window.console) {
              console.error(oError);
            }

          }.bind(this)
        );
      },

      /**
       * Trie les traces et calcule les indicateurs.
       *
       * @param {Array} aRows Traces provenant de AuditSet
       */
      prepareAuditRows: function (aRows) {

        var aAuditRows =
          aRows || [];

        /*
         * Tri décroissant sur la date et l'heure.
         */
        aAuditRows.sort(
          function (oFirst, oSecond) {

            var iFirstTimestamp =
              this.getTimestampValue(
                oFirst.TimestampLog
              );

            var iSecondTimestamp =
              this.getTimestampValue(
                oSecond.TimestampLog
              );

            return (
              iSecondTimestamp -
              iFirstTimestamp
            );

          }.bind(this)
        );

        this.getView()
          .getModel("audit")
          .setData({

            summary: {

              totalActions:
                aAuditRows.length,

              statusChanges:
                aAuditRows.filter(
                  function (oAudit) {

                    return (
                      oAudit.Action ===
                      "STATUS_CHANGE"
                    );
                  }
                ).length,

              assignmentChanges:
                aAuditRows.filter(
                  function (oAudit) {

                    return (
                      oAudit.Action ===
                      "ASSIGNMENT_CHANGE"
                    );
                  }
                ).length,

              anomalyCreations:
                aAuditRows.filter(
                  function (oAudit) {

                    return (
                      oAudit.Action ===
                      "ANOMALY_CREATE"
                    );
                  }
                ).length,

              reopenings:
  aAuditRows.filter(
    function (oAudit) {

      return (
        oAudit.Action === "STATUS_CHANGE" &&
        oAudit.OldVal === "RESOLVED" &&
        oAudit.NewVal === "IN_PROGRESS"
      );
    }
  ).length
            },

            rows:
              aAuditRows
          });
      },

      /**
       * Convertit une date OData ou JavaScript en timestamp numérique.
       *
       * @param {*} vTimestamp Horodatage reçu depuis OData
       * @returns {number} Timestamp numérique
       */
      getTimestampValue: function (
        vTimestamp
      ) {

        var oDate;
        var aODataDate;

        if (!vTimestamp) {
          return 0;
        }

        /*
         * Cas où le modèle OData retourne déjà un objet Date.
         */
        if (
          vTimestamp instanceof Date
        ) {
          return vTimestamp.getTime();
        }

        /*
         * Cas OData V2 :
         * /Date(1723456789000)/
         */
        if (
          typeof vTimestamp === "string"
        ) {

          aODataDate =
            /\/Date\((\d+)\)\//
              .exec(vTimestamp);

          if (
            aODataDate &&
            aODataDate[1]
          ) {
            return Number(
              aODataDate[1]
            );
          }
        }

        /*
         * Cas ISO :
         * 2026-07-13T15:30:00
         */
        oDate =
          new Date(vTimestamp);

        if (
          isNaN(oDate.getTime())
        ) {
          return 0;
        }

        return oDate.getTime();
      },

      /**
       * Réinitialise les filtres du dashboard.
       */
      onResetFilters: function () {

        this.byId("auditUserName")
          .setValue("");

        this.byId("auditAction")
          .setSelectedKey("");

        this.byId("auditObjectKey")
          .setValue("");

        this.onLoad();
      }

    }
  );
});