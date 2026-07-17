sap.ui.define([
  "./BaseController",
  "./formatter",
  "sap/ui/model/json/JSONModel",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator",
  "sap/m/MessageBox",
  "sap/m/MessageToast"
], function (
  BaseController,
  formatter,
  JSONModel,
  Filter,
  FilterOperator,
  MessageBox,
  MessageToast
) {
  "use strict";

  /**
   * Convertit une valeur OData en nombre.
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

  return BaseController.extend(
    "zfic.dashboard.Comptable",
    {

      formatter: formatter,

      /**
       * Initialisation du dashboard Comptable.
       */
      onInit: function () {

        var oWorkModel = new JSONModel({
          summary: {
            newCount: 0,
            progressCount: 0,
            pendingCount: 0,
            resolvedCount: 0,
            criticalCount: 0
          },

          rows: []
        });

        this.getView().setModel(
          oWorkModel,
          "work"
        );

        this.getRouter()
          .getRoute("comptable")
          .attachPatternMatched(
            this.onLoad,
            this
          );
      },

      /**
       * Ajoute un filtre uniquement lorsque la valeur est renseignée.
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
       * Charge les anomalies depuis AnomalySet.
       */
      onLoad: function () {

        var sBukrs =
          (this.byId("accBukrs").getValue() || "").trim();

        var sGjahr =
          (this.byId("accGjahr").getValue() || "").trim();

        var sStatus =
          this.byId("accStatus").getSelectedKey();

        var aFilters = [];

        this.addFilter(
          aFilters,
          "Rbukrs",
          sBukrs
        );

        this.addFilter(
          aFilters,
          "Gjahr",
          sGjahr
        );

        this.addFilter(
          aFilters,
          "Status",
          sStatus
        );

        this.getView().setBusy(true);

        this.readOData(
          "/AnomalySet",
          aFilters
        ).then(

          function (aRows) {

            this.prepareRows(aRows);

            this.getView().setBusy(false);

          }.bind(this),

          function (oError) {

            this.getView().setBusy(false);

            MessageBox.error(
              "Erreur lors du chargement des anomalies."
            );

            if (window.console) {
              console.error(oError);
            }

          }.bind(this)
        );
      },

      /**
       * Trie les anomalies et calcule les indicateurs.
       *
       * @param {Array} aRows Liste des anomalies
       */
      prepareRows: function (aRows) {

        var aAnomalies = aRows || [];

        /*
         * Tri :
         * 1. Critique
         * 2. Majeure
         * 3. Mineure
         *
         * Puis montant décroissant.
         */
        aAnomalies.sort(
          function (oFirst, oSecond) {

            var mGravityOrder = {
              C: 1,
              M: 2,
              I: 3
            };

            var iFirstGravity =
              mGravityOrder[oFirst.Gravity] || 9;

            var iSecondGravity =
              mGravityOrder[oSecond.Gravity] || 9;

            if (
              iFirstGravity !==
              iSecondGravity
            ) {
              return (
                iFirstGravity -
                iSecondGravity
              );
            }

            return Math.abs(
              toNumber(oSecond.AmountRef)
            ) - Math.abs(
              toNumber(oFirst.AmountRef)
            );
          }
        );

        this.getView()
          .getModel("work")
          .setData({

            summary: {

              newCount:
                aAnomalies.filter(
                  function (oAnomaly) {
                    return oAnomaly.Status === "NEW";
                  }
                ).length,

              progressCount:
                aAnomalies.filter(
                  function (oAnomaly) {
                    return oAnomaly.Status === "IN_PROGRESS";
                  }
                ).length,

              pendingCount:
                aAnomalies.filter(
                  function (oAnomaly) {
                    return oAnomaly.Status === "PENDING";
                  }
                ).length,

              resolvedCount:
                aAnomalies.filter(
                  function (oAnomaly) {
                    return oAnomaly.Status === "RESOLVED";
                  }
                ).length,

              criticalCount:
                aAnomalies.filter(
                  function (oAnomaly) {

                    return (
                      oAnomaly.Gravity === "C" &&
                      oAnomaly.Status !== "CLOSED"
                    );
                  }
                ).length
            },

            rows:
              aAnomalies
          });
      },

      /**
       * Retourne l'anomalie associée au bouton sélectionné.
       *
       * @param {sap.ui.base.Event} oEvent Événement du bouton
       * @returns {Object} Ligne sélectionnée
       */
      getRowFromEvent: function (oEvent) {

        return oEvent
          .getSource()
          .getBindingContext("work")
          .getObject();
      },

      /**
       * Transition NEW vers IN_PROGRESS.
       */
      onTake: function (oEvent) {

        var oRow =
          this.getRowFromEvent(oEvent);

        this.changeStatus(
          oRow,
          "IN_PROGRESS"
        );
      },

      /**
       * Transition IN_PROGRESS vers PENDING.
       */
      onPending: function (oEvent) {

        var oRow =
          this.getRowFromEvent(oEvent);

        this.changeStatus(
          oRow,
          "PENDING"
        );
      },

      /**
       * Transition vers RESOLVED.
       */
      onResolve: function (oEvent) {

        var oRow =
          this.getRowFromEvent(oEvent);

        this.changeStatus(
          oRow,
          "RESOLVED"
        );
      },

      /**
       * Transition RESOLVED vers CLOSED.
       */
      onClose: function (oEvent) {

        var oRow =
          this.getRowFromEvent(oEvent);

        this.changeStatus(
          oRow,
          "CLOSED"
        );
      },

      /**
       * Envoie une mise à jour vers AnomalySet.
       *
       * Le backend ABAP reste responsable :
       * - de la validation des transitions ;
       * - de la modification de ZFIC_ANOM ;
       * - de la création de la trace ZFIC_AUDIT ;
       * - du COMMIT ou du ROLLBACK.
       *
       * @param {Object} oRow Anomalie concernée
       * @param {string} sNewStatus Nouveau statut
       */
      changeStatus: function (
        oRow,
        sNewStatus
      ) {

        var oModel =
          this.getODataModel();

        var sAssignedTo =
          (
            this.byId("accAssignee").getValue() ||
            "JULFUN41"
          ).trim();

        var sPath =
          oModel.createKey(
            "/AnomalySet",
            {
              AnomId: oRow.AnomId
            }
          );

        var oPayload = {
          AnomId: oRow.AnomId,
          Status: sNewStatus,
          AssignedTo: sAssignedTo
        };

        this.getView().setBusy(true);

        /*
         * Récupération du token CSRF avant l'UPDATE.
         */
        oModel.refreshSecurityToken(

          function () {

            oModel.update(
              sPath,
              oPayload,
              {
                merge: true,
                refreshAfterChange: false,

                success: function () {

                  MessageToast.show(
                    "Statut mis à jour : " +
                    sNewStatus
                  );

                  /*
                   * Recharger le tableau et les KPI.
                   */
                  this.onLoad();

                }.bind(this),

                error: function (oError) {

                  this.getView().setBusy(false);

                  MessageBox.error(
                    this.getODataErrorMessage(
                      oError
                    )
                  );

                }.bind(this)
              }
            );

          }.bind(this),

          function () {

            this.getView().setBusy(false);

            MessageBox.error(
              "Impossible de récupérer le token de sécurité CSRF."
            );

          }.bind(this),

          false
        );
      },

      /**
       * Extrait un message compréhensible d'une erreur OData.
       *
       * @param {Object} oError Erreur OData
       * @returns {string} Message utilisateur
       */
      getODataErrorMessage: function (oError) {

        var oResponse;

        if (
          oError &&
          oError.responseText
        ) {

          try {

            oResponse =
              JSON.parse(
                oError.responseText
              );

            if (
              oResponse.error &&
              oResponse.error.message
            ) {

              return (
                oResponse.error.message.value ||
                oResponse.error.message
              );
            }

          } catch (oException) {

            return oError.responseText;
          }
        }

        return "Erreur technique lors de la mise à jour de l'anomalie.";
      },

      /**
       * Réinitialise les filtres du dashboard Comptable
       * puis recharge les anomalies.
       */
      onResetFilters: function () {

        this.byId("accBukrs")
          .setValue("");

        this.byId("accGjahr")
          .setValue("");

        this.byId("accStatus")
          .setSelectedKey("");

        this.byId("accAssignee")
          .setValue("JULFUN41");

        this.onLoad();
      }

    }
  );
});