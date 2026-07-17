# ZFIC UI5 Dashboard MVC

Application SAPUI5 de suivi, de contrôle et d’analyse des données comptables dans un environnement SAP S/4HANA 2023.

L’application fournit des tableaux de bord adaptés à plusieurs profils utilisateurs : Auditeur, Comptable et Directeur Administratif et Financier.

---

## Présentation

ZFIC UI5 Dashboard MVC permet de centraliser les informations comptables, d’afficher les indicateurs clés et de faciliter l’identification des anomalies financières.

L’interface utilisateur est développée avec SAPUI5 selon l’architecture MVC. Les données sont récupérées depuis SAP S/4HANA à travers un service SAP Gateway OData.

---

## Objectifs

L’application permet de :

- centraliser les données financières ;
- afficher des indicateurs clés de performance ;
- consulter les documents comptables ;
- détecter et afficher les anomalies ;
- présenter les montants concernés ;
- filtrer et rechercher les données ;
- adapter les fonctionnalités selon le rôle de l’utilisateur ;
- faciliter le contrôle et la prise de décision ;
- préparer l’intégration dans SAP Fiori Launchpad.

---

## Profils utilisateurs

### Auditeur

Le tableau de bord Auditeur permet de :

- consulter les anomalies détectées ;
- identifier les documents comptables concernés ;
- analyser les montants associés ;
- consulter le niveau de risque ;
- filtrer les résultats ;
- rechercher un document précis ;
- suivre les anomalies nécessitant une vérification.

### Comptable

Le tableau de bord Comptable permet de :

- consulter les documents comptables ;
- identifier les documents présentant une anomalie ;
- vérifier les informations financières ;
- examiner les montants et les statuts ;
- rechercher et filtrer les écritures ;
- suivre les opérations nécessitant une correction.

### Directeur Administratif et Financier

Le tableau de bord DAF fournit une vue synthétique permettant de :

- consulter les principaux KPI ;
- suivre le nombre total de documents ;
- visualiser le nombre d’anomalies ;
- analyser les montants financiers concernés ;
- consulter la répartition des risques ;
- superviser les tendances globales ;
- disposer d’informations utiles à la prise de décision.

---

## Technologies utilisées

- SAP S/4HANA 2023
- ABAP
- SAP Gateway
- OData V2
- SAPUI5
- SAP Fiori
- JavaScript
- XML Views
- JSON
- CSS
- Git
- GitHub

---

## Architecture

L’application utilise l’architecture MVC de SAPUI5.

### Model

Le modèle contient les données récupérées depuis le service OData.

La source de données principale est configurée dans :

```text
manifest.json
