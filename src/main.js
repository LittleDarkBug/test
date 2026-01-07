import './styles/main.css';
import WebXRPolyfill from 'webxr-polyfill';
import { Application } from './app/Application.js';


const app = new Application();
app.initialize();
