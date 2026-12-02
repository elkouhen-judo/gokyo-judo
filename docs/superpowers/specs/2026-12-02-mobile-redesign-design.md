# Refonte mobile « Tatami » — design

## Intention
L'app sert surtout sur téléphone. Parcours type : **réviser les vidéos, puis faire les défis**. L'utilisateur a choisi la direction **C · Tatami** (immersive, marquée judo) parmi trois maquettes (A Lecteur, B Playlist, C Tatami).

## Approches
- **Retravailler la mise en page dans Streamlit (retenu)** : CSS + réorganisation, le code existant est conservé.
- Composant HTML/JS dédié (swipe, transitions) : réécriture lourde. Écarté.
- Sortir de Streamlit : disproportionné. Écarté.

## Contraintes
- **Paysage : inchangé.** La vidéo reste en plein écran comme aujourd'hui (règle CSS actuelle, flèches ← → latérales actuelles conservées). Aucune surimpression ajoutée.
- Bascule clair/sombre conservée.

## Design (portrait)
1. **Palette Tatami** sur les 3 pages : sombre = encre `#111` / crème `#f4efe6` / rouge `#e0483e` ; clair = « papier » (fond crème, texte encre, même rouge). Remplace le bleu actuel.
2. **Page Techniques** :
   - En haut : barre de progression en segments façon stories (un segment par technique de la famille, remplis jusqu'à la technique courante) ; ligne « FAMILLE » en rouge à gauche, « 3 / 6 » + bouton thème à droite.
   - **Grande carte** arrondie : photo de la technique en fond (les 35 ont une photo), bouton lecture rond au centre, en bas sur dégradé : nom japonais en kanji (rouge), nom, description.
   - Au tap sur lecture : la vidéo YouTube se lance dans la carte (bandes noires au-dessus/en dessous, car la vidéo est horizontale) ; tourner le téléphone donne le plein écran actuel.
   - Sous la carte : bouton rond ←, gros bouton rouge « Suivante → » (devient « 🎯 Passer au défi » sur la dernière technique de la famille), bouton rond ☰ qui ouvre le choix famille / technique (remplace les deux menus déroulants).
   - Barre d'onglets flottante en pilule en bas : 🥋 Techniques · 📖 Référentiel · 🎯 Défi. Masquée en paysage.
3. **Référentiel et Défi UV2** : même palette, même en-tête compact et même barre d'onglets ; contenu inchangé.
4. **Données** : ajout d'un champ `kanji` aux 35 techniques de `techniques.json` (liste fournie à l'utilisateur pour relecture).

## Non-objectifs
Swipe entre vidéos, transitions animées, surimpressions en paysage, changement du contenu des pages Référentiel et Défi.

## Mes choix (à corriger si besoin)
- Flèches du paysage gardées (« garder le mode paysage » demandé plus tôt).
- Vidéo lancée dans la carte avec bandes noires plutôt que réduire la carte au format 16:9.
- Ajout des kanji (sinon la ligne rouge affiche seulement la famille).
- Lecture au tap sans recharger la page : poster YouTube via `srcdoc` de l'iframe.

## Laissé au builder
Détails CSS, widget du menu ☰ (`st.popover` pressenti), vérification dans Chrome en portrait 390×844 et paysage 844×390.
