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

  /**
   * Convertit une valeur reçue depuis OData en nombre.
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
    "zfic.dashboard.Daf",
    {

      formatter: formatter,

      /**
       * Initialisation du dashboard DAF.
       */
      onInit: function () {

        var oDafModel = new JSONModel({
          summary: {
            complianceRate: 0,
            openCritical: 0,
            resolutionRate: 0,
            averageDays: 0,
            exposure: 0,
            totalOpen: 0
          },

          gravity: [],

          rules: [],

          alerts: []
        });

        this.getView().setModel(
          oDafModel,
          "daf"
        );

        this.getRouter()
          .getRoute("daf")
          .attachPatternMatched(
            this.onLoad,
            this
          );
      },

      /**
       * Ajoute un filtre seulement si la valeur est renseignée.
       *
       * @param {Array} aFilters Liste de filtres
       * @param {string} sField Champ OData
       * @param {string} sValue Valeur du filtre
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
       * Charge les KPI et les anomalies.
       */
      onLoad: function () {

        var sBukrs =
          (this.byId("dafBukrs").getValue() || "").trim();

        var sGjahr =
          (this.byId("dafGjahr").getValue() || "").trim();

        var sPoper =
          (this.byId("dafPoper").getValue() || "").trim();

        var aKpiFilters = [];
        var aAnomalyFilters = [];

        this.addFilter(
          aKpiFilters,
          "Rbukrs",
          sBukrs
        );

        this.addFilter(
          aKpiFilters,
          "Gjahr",
          sGjahr
        );

        this.addFilter(
          aKpiFilters,
          "Poper",
          sPoper
        );

        this.addFilter(
          aAnomalyFilters,
          "Rbukrs",
          sBukrs
        );

        this.addFilter(
          aAnomalyFilters,
          "Gjahr",
          sGjahr
        );

        this.getView().setBusy(true);

        Promise.all([
          this.readOData(
            "/KpiSet",
            aKpiFilters
          ),

          this.readOData(
            "/AnomalySet",
            aAnomalyFilters
          )
        ]).then(

          function (aResults) {

            var aKpis = aResults[0];
            var aAnomalies = aResults[1];

            this.buildDashboard(
              aKpis,
              aAnomalies
            );

            this.getView().setBusy(false);

          }.bind(this),

          function (oError) {

            this.getView().setBusy(false);

            MessageBox.error(
              "Erreur lors du chargement du dashboard Direction financière."
            );

            if (window.console) {
              console.error(oError);
            }

          }.bind(this)
        );
      },

      /**
       * Calcule les indicateurs affichés dans le dashboard.
       *
       * @param {Array} aKpis Données de KpiSet
       * @param {Array} aAnomalies Données de AnomalySet
       */
      buildDashboard: function (
        aKpis,
        aAnomalies
      ) {

        var iTotal = 0;
        var iNew = 0;
        var iResolved = 0;
        var iClosed = 0;

        var nWeightedDays = 0;
        var iResolvedWeight = 0;

        var nExposure = 0;

        var mGravity = {
          C: 0,
          M: 0,
          I: 0
        };

        var mRules = {};

        var aOpenAnomalies;
        var aCriticalAlerts;

        /*
         * Agrégation des données KPI.
         */
        (aKpis || []).forEach(
          function (oKpi) {

            var iResolvedForRow =
              toNumber(oKpi.CntResol) +
              toNumber(oKpi.CntClosed);

            iTotal +=
              toNumber(oKpi.CntTotal);

            iNew +=
              toNumber(oKpi.CntNew);

            iResolved +=
              toNumber(oKpi.CntResol);

            iClosed +=
              toNumber(oKpi.CntClosed);

            if (iResolvedForRow > 0) {

              nWeightedDays +=
                toNumber(oKpi.AvgDays) *
                iResolvedForRow;

              iResolvedWeight +=
                iResolvedForRow;
            }

            var sRuleId =
              oKpi.RuleId || "N/A";

            mRules[sRuleId] =
              (mRules[sRuleId] || 0) +
              toNumber(oKpi.CntTotal);
          }
        );

        /*
         * Solution de secours si KpiSet est vide.
         */
        if (
          iTotal === 0 &&
          aAnomalies &&
          aAnomalies.length > 0
        ) {

          iTotal =
            aAnomalies.length;

          iNew =
            aAnomalies.filter(
              function (oAnomaly) {
                return oAnomaly.Status === "NEW";
              }
            ).length;

          iResolved =
            aAnomalies.filter(
              function (oAnomaly) {
                return oAnomaly.Status === "RESOLVED";
              }
            ).length;

          iClosed =
            aAnomalies.filter(
              function (oAnomaly) {
                return oAnomaly.Status === "CLOSED";
              }
            ).length;

          aAnomalies.forEach(
            function (oAnomaly) {

              var sRuleId =
                oAnomaly.RuleId || "N/A";

              mRules[sRuleId] =
                (mRules[sRuleId] || 0) + 1;
            }
          );
        }

        /*
         * Anomalies encore ouvertes.
         */
        aOpenAnomalies =
          (aAnomalies || []).filter(
            function (oAnomaly) {
              return oAnomaly.Status !== "CLOSED";
            }
          );

        /*
         * Exposition et gravité.
         */
        aOpenAnomalies.forEach(
          function (oAnomaly) {

            var sGravity =
              oAnomaly.Gravity || "I";

            mGravity[sGravity] =
              (mGravity[sGravity] || 0) + 1;

            nExposure +=
              Math.abs(
                toNumber(oAnomaly.AmountRef)
              );
          }
        );

        /*
         * Alertes critiques les plus importantes.
         */
        aCriticalAlerts =
          aOpenAnomalies
            .filter(
              function (oAnomaly) {
                return oAnomaly.Gravity === "C";
              }
            )
            .sort(
              function (oFirst, oSecond) {

                return Math.abs(
                  toNumber(oSecond.AmountRef)
                ) - Math.abs(
                  toNumber(oFirst.AmountRef)
                );
              }
            )
            .slice(0, 10);

        /*
         * Alimentation du modèle JSON du dashboard.
         */
        this.getView()
          .getModel("daf")
          .setData({

            summary: {

              complianceRate:
                iTotal > 0
                  ? ((iTotal - iNew) * 100 / iTotal)
                  : 0,

              openCritical:
                mGravity.C || 0,

              resolutionRate:
                iTotal > 0
                  ? ((iResolved + iClosed) * 100 / iTotal)
                  : 0,

              averageDays:
                iResolvedWeight > 0
                  ? (nWeightedDays / iResolvedWeight)
                  : 0,

              exposure:
                nExposure,

              totalOpen:
                aOpenAnomalies.length
            },

            gravity: [
              {
                code: "C",
                label: "Critique",
                count: mGravity.C || 0
              },
              {
                code: "M",
                label: "Majeure",
                count: mGravity.M || 0
              },
              {
                code: "I",
                label: "Mineure",
                count: mGravity.I || 0
              }
            ],

            rules:
              Object.keys(mRules)
                .sort()
                .map(
                  function (sRuleId) {
                    return {
                      ruleId: sRuleId,
                      count: mRules[sRuleId]
                    };
                  }
                ),

            alerts:
              aCriticalAlerts
          });
      },

      /**
       * Réinitialise les filtres du dashboard DAF
       * puis recharge toutes les données.
       */
      onResetFilters: function () {

        this.byId("dafBukrs")
          .setValue("");

        this.byId("dafGjahr")
          .setValue("");

        this.byId("dafPoper")
          .setValue("");

        this.onLoad();
      }

    }
  );
});