import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import { initializeApp} from 'firebase/app';
import { getAnalytics} from 'firebase/analytics';

const firebaseConfig = {
  apiKey: "AIzaSyAVs24nX-g4oJ73niZFgBK0lRQ8DKzbrss",
  authDomain: "chatdb-85e96.firebaseapp.com",
  databaseURL: "https://chatdb-85e96-default-rtdb.firebaseio.com",
  projectId: "chatdb-85e96",
  storageBucket: "chatdb-85e96.firebasestorage.app",
  messagingSenderId: "83886014919",
  appId: "1:83886014919:web:bdd6c3be505f7fb7b559e2",
  measurementId: "G-C01L1VJDE4"
};

bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
