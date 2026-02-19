import * as admin from "firebase-admin";

const serviceAccount = {
  type: "service_account",
  project_id: "jiwara-1f8e8",
  private_key_id: "cda6047532039f2506ab63f29e8fd234cb4dd490",
  private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n") ||
    "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQDK4LzHDAc9a07d\n9wsNkKEpOLt+V2BrIOXlz+2Orx+/D7+fwyYHFjixtnzXT9ZXoiWuUoi8pqyt3hnz\nbYHZ2pE32ZTico2uxyey7zITQibRZh/DVVqNaz3DtpPtCKtZesqaNBhB4E+WR948\nGjvgrL+c6gTEjf4p3pd7L1riI6xu4+uegjbqoD2qLgXnSgEIC/+XQz0dm/M7PFo5\nP4VB+DgGTTHMczSosbKmz5lCKunBi1DKMjDtVpFw9iyiAwdJKNXKm+9a9buqGLA8\nrC17TFNis1nasZJfJrGucPcp+yxfycFSgQ2yQKkTM2Hq637t/GATyTBTor8hzKVx\nBznMteT5AgMBAAECggEADyld+ksoFFs7ZOO0QAKFxMigXHgHtOHbxIG2SXJFf1gc\nNEKXijKLMJ7IdCfbhyePRNiWrvCO2ZyOWG6f5GnM7f1U/tpcQ8pO6XSuS5mnQIFv\nEMBFeOmhj0mLAw0hjxmZ4A3SHUQ39m1vCpNUU71dQYsMqarJ6pOfwv0+P8W2OoAs\nYLMWZ/aPYUO8iy2TkDIq1H+inTXxaimYuzCECjLX5w3pPaoxWlMmkFIEwTGaTfRy\nOOozpNzDQDf6yfEnlvtWy1iNrXRHTxbn55mOg1F2KEy1OEglp5pMVDMZn5Qeby8N\n15n3rpnoN56oLSIrXC91VyIYqwyuqLDD3H4q8TsPfQKBgQD1drzkluCKtJ8WowoZ\nbAcYbiurg6RiOUisKs3/LD49/ITmtf+Qu5Qw7MwIO+4Uthx5GNTbNbVnGB35AzXq\n4WmdcV+/3w3u0kbq+lwIb3HxNqt7JiNxgfkWbSpwX2uEHM0XOj3MZEVJa5BhQlQ8\nmfcjfMpmdjGN/pirDB2mWSs3VQKBgQDTlgwCfy+gx19n9b+fzcsQ6imBEP5QzYaM\nSfBNlYRX8dOsKP9hXGHrY8QU/gNCExcgRoSSmBpsYHAHgmwSdDeApyZcq4mtH2qk\n8YiTfzzsuSM+qJEBqNH7j3/moUg+hNitCjMCwuPFSlEzB9U2DXeIywhCdG2+jsNq\nEPePsXrvFQKBgQDxEv2vj5LWB1DbnaK0lwlc8A7Js0+F/HaoSJ3qSByVKmWoZQSr\ns952MoqsZ5eLFdRfBok/Bb+0kdYWExYoKdxdedStD7eSX0ixTNOIoVOJsMS3/RwA\nRcNKSErO9JgWt2ahslyxWaVG13KEYu1yW1CCtPPfr6M5rttn2k1ga+DqxQKBgBsj\nhcrUMXG34N7ewINozAERZ91sJpKKqhVYboAlC2KUXAgbAhak2NJua3od0qEo/bBg\nGyUKaWk5PWVZLy92xJ+10M/WGMSh4PXjHRd+HHxoisLAsEi8NKLFlywnx7JtK7WW\nN1DFWp21mJCpEonqVEixcg/EC0eD3EDAiGBf7Vq5AoGAQQKG49qiRsU5pbingdl2\nr7u7HEOHvhi2SxNvuQSnCwOgl/F20NCqZn3YBmrPOqb2oasj/7jxo+Gp3qoBG5ON\nAJX3hEU9tZOlZXjwYSv+sAYuw8ku9+ji3L/w9bI7q5NkjO7kFaj2j0Kr3MseyzYl\nXggmKoFXLVO6Vh4uXvhSzGk=\n-----END PRIVATE KEY-----\n",
  client_email: "firebase-adminsdk-fbsvc@jiwara-1f8e8.iam.gserviceaccount.com",
  client_id: "102917984179375854308",
  auth_uri: "https://accounts.google.com/o/oauth2/auth",
  token_uri: "https://oauth2.googleapis.com/token",
};

function initAdmin() {
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
      projectId: "jiwara-1f8e8",
    });
  }
  return admin;
}

const adminApp = initAdmin();
const adminDb = adminApp.firestore();
const adminAuth = adminApp.auth();

export { adminApp, adminDb, adminAuth };
