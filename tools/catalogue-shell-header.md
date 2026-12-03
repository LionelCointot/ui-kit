
## Couleurs de l'en-tête de `lc-app-shell` (propriétés CSS données par le thème)

Jetons `shell.header-*` du fichier de thème de l'application, émis par `lc-tokens build` ; le kit ne leur donne pas de valeur, sauf au fond. Détail : JSDoc de `lc-app-shell`, ADR 0014.
- `--lc-shell-header-background` : fond de l'en-tête et de la barre de page.
- `--lc-shell-header-color` : texte et icônes ; sa présence active la portée de couleurs locale de l'en-tête et de la barre de page (surfaces, texte, filets, anneau de focus déduits du fond et du texte) ; sans elle, rien ne change ; sans effet en contrastes forcés.
- `--lc-shell-header-accent` : fond du bouton plein de l'en-tête (défaut : l'accent de la page).
- `--lc-shell-header-on-accent` : texte sur cet accent (défaut : celui de la page).
