
const {
    initializeApp,
    applicationDefault,
    cert,
    getApps
} = require("firebase-admin/app");

const projectId = process.env.FIREBASE_PROJECT_ID || "researchhub-13956";
const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
const credential = serviceAccountJson
    ? cert(JSON.parse(serviceAccountJson))
    : applicationDefault();

const firebaseApp = getApps().length
    ? getApps()[0]
    : initializeApp({
        credential,
        projectId
    });

module.exports = firebaseApp;
