import { mount } from 'svelte';
// CIL design tokens, loaded before the app's own CSS
import './styles/tokens.css';
import './app.css';
import App from './App.svelte';

const app = mount(App, {
  target: document.getElementById('app')!
});

export default app;
