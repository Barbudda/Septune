---
name: banques-references
description: Répertoire de banques de références visuelles gratuites, rangées par la décision qu'elles servent - composition, typographie, couleur, mouvement, icônes, texture, 3D, images, primitives accessibles. Chaque entrée dit quel défaut elle aide à fuir, avec sa licence et son coût. Inclut le protocole pour s'en servir sans produire un pastiche. À utiliser avant de choisir une palette, deux polices, une courbe d'animation ou un jeu d'icônes, quand un rendu « sent l'IA » sans qu'on sache dire pourquoi, et pour sortir d'un défaut nommé par les 38 signaux vibecodés.
---

# Banques de références gratuites

**Le rendu IA ne vient pas d'un manque de talent, il vient des défauts.** Inter parce qu'elle est
là, `blue-500` parce qu'elle est première, Lucide parce qu'elle est installée, `ease-in-out` parce
que c'est le mot qu'on connaît. Chacun de ces choix est raisonnable seul ; ensemble ils forment la
signature que `signaux-vibecodes` énumère. Une banque de références ne sert pas à copier : elle
sert à **avoir vu assez d'alternatives pour que le défaut redevienne un choix**.

Liens vérifiés le 2026-10-30 (code HTTP). Ceux marqués « refuse les robots » existent et
s'ouvrent dans un navigateur, mais répondent 401/403/429 à un appel automatisé : les consulter à la
main, ne pas chercher à les lire par script.

## Protocole — trois références avant de décider

Sans méthode, une banque devient un catalogue dont on tire un pastiche. La règle :

1. **Trois sources, jamais une.** Un seul site de référence produit une copie. Trois forcent à
   abstraire ce qui est commun et à choisir.
2. **Nommer ce qu'on prend.** « Je prends le rythme vertical de A, le contraste typographique de B,
   rien de la couleur. » Écrit dans `DESIGN.md`, cette phrase se vérifie plus tard.
3. **Prendre une structure, pas un effet.** Un effet copié est visible et daté. Une structure —
   une hiérarchie, une densité, un rythme de section — se réincarne dans un autre projet sans qu'on
   reconnaisse la source.
4. **Refuser ce qui est à la mode cette saison.** Si trois sites de la page d'accueil d'une galerie
   ont le même effet, ce n'est plus une différenciation : c'est le prochain signal vibecodé.

## Composition et mise en page

Contre les signaux #17 (trois cartes en rang), #19 (hero centré) et le gabarit de section répété.

| Banque | Ce qu'on y trouve | Note |
|---|---|---|
| [Awwwards](https://www.awwwards.com/) | sites primés par un jury, très animés | le plus riche, mais attention : c'est aussi d'ici que viennent les modes |
| [Godly](https://godly.website/) | flux quotidien curé, site et police citées ensemble | le meilleur rapport signal/bruit |
| [Land-book](https://land-book.com/) | galerie filtrable **par type de page** | le plus utile pour « à quoi ressemble une page tarifs crédible » |
| [Best Website Gallery](https://bestwebsite.gallery/) | sélection à la main depuis 2008 | un seul curateur, donc un goût cohérent |
| [Httpster](https://httpster.net/) | parti pris minimal et typographique | bon antidote au tout-dégradé |
| [Minimal Gallery](https://minimal.gallery/) | minimalisme assumé | pour apprendre à retirer |
| [One Page Love](https://onepagelove.com/) | pages uniques, structures complètes | pertinent pour une vitrine d'artisan |
| [Lapa Ninja](https://www.lapa.ninja/) | milliers de landing pages | volume, à filtrer |
| [Curated.design](https://www.curated.design/) | annuaire de ressources de design | méta-banque, utile pour creuser un sujet |
| [Refero](https://refero.design/) | captures de **vraies interfaces** produit, par motif | pour un SaaS : comment un vrai réglage est dessiné |
| [Screenlane](https://screenlane.com/) | écrans mobile et web par motif | états vides, onboarding, paramètres |
| [SiteInspire](https://www.siteinspire.com/) | galerie sobre, filtrable par style et secteur | refuse les robots |
| [Mobbin](https://mobbin.com/) | parcours complets d'applications réelles | gratuit limité, le reste payant |

## Typographie

Contre le signal #2 (Inter par défaut) et la règle de BONDS : **deux polices distinctives, Inter,
Geist et Space Grotesk exclues par défaut**.

| Banque | Ce qu'on y trouve |
|---|---|
| [Typewolf](https://www.typewolf.com/) | ce qui se porte vraiment, et des **couples de polices** documentés site par site |
| [Fonts In Use](https://fontsinuse.com/) | la typographie en contexte réel, classée par industrie et par époque |
| [Fontshare](https://www.fontshare.com/) | familles gratuites pour usage commercial, souvent avec du caractère |
| [Velvetyne](https://velvetyne.fr/) | fonderie libre française, formes franchement non conventionnelles |
| [Use & Modify](https://usemodify.com/) | catalogue de polices libres, licences explicites |
| [Google Fonts](https://fonts.google.com/) | le fonds commun — s'en servir, mais trier au-delà des quinze premières |
| [Type Scale](https://www.type-scale.com/) | construire une échelle typographique cohérente |

**La règle pratique** : une serif éditoriale pour les titres, une grotesque de caractère pour le
texte — ou l'inverse — et le contraste entre les deux doit se voir à trois mètres. Deux polices qui
se ressemblent, c'est une police et du bruit.

## Couleur

Contre les signaux #1 (dégradé violent), #3 (violet-noir), #29 (néon) et #30 (pastels Tailwind).

| Banque | Ce qu'on y trouve |
|---|---|
| [Happy Hues](https://www.happyhues.co/) | des palettes **montrées en situation**, avec le rôle de chaque teinte |
| [Open Color](https://yeun.github.io/open-color/) | échelles pensées pour l'interface, plus nuancées que les défauts |
| [OKLCH](https://oklch.com/) | construire en `oklch` — luminosité perceptuelle constante, ce qu'exige BONDS |
| [Realtime Colors](https://realtimecolors.com/) | essayer une palette sur une vraie page avant de l'adopter |
| [ColorBox](https://www.colorbox.io/) | générer une échelle par courbes, pas à l'œil |
| [Color Hunt](https://colorhunt.co/) | volume de palettes — à utiliser comme point de départ, jamais tel quel |
| [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/) | vérifier le 4,5:1 exigé, avant de livrer |

**L'erreur à éviter** : choisir une palette avant d'avoir un fond. Le fond teinté ou texturé
(jamais blanc pur) décide de tout le reste.

### La règle des deux bases et de l'accent inattendu

Relevée le 2026-10-30 sur un reel d'avant/après envoyé par Hugo, et cohérente avec ce que BONDS
exige déjà (« 1 accent fort + 2-3 neutres riches ») — mais elle dit la chose qui manquait :
**l'accent doit surprendre par rapport aux bases.** Deux couleurs sûres rendent une page correcte ;
c'est la troisième, inattendue, qui la rend mémorable.

Les trois exemples montrés, avec leurs codes, comme matière à comparer :

| Les deux bases | L'accent inattendu | Ce que ça change |
|---|---|---|
| Sky Blue `#0593C6` + White `#FCFFFF` | **Hot Pink** | « correct » devient « on s'arrête de défiler » |
| Midnight Black `#02070A` + Electric Blue `#0297DE` | **Cantaloupe Orange `#FC734D`** | « propre » devient « ça a l'air cher » |
| Deep Blue `#09318D` + Pure White | **Bubblegum Pink** | un SaaS d'entreprise de plus devient reconnaissable |

Trois observations qui en font une règle utilisable, pas un truc :

1. **Les bases restent sages.** Un bleu et un blanc, un noir et un bleu : rien d'audacieux. Toute
   l'audace tient dans une seule couleur, sur une faible surface. C'est ce qui la rend tenable sur
   un site de client — et ce qui la distingue du dégradé violent du signal n°1, qui, lui, étale
   deux teintes saturées sur tout un hero.
2. **L'accent n'est pas une variante de la base.** Un bleu plus clair à côté d'un bleu n'est pas un
   accent, c'est du bruit. L'orange contre le bleu, le rose contre le bleu marine : c'est l'écart
   qui porte l'effet.
3. **Un seul.** Deux accents s'annulent, et la page retombe dans l'arc-en-ciel que le signal n°4
   relève.

**Le piège, et il est sérieux** : ce reel montre des maquettes, pas des sites livrés. Un rose vif
mal posé donne exactement le rendu néon du signal n°29. L'accent se juge sur sa **surface** (un
bouton, un trait, un chiffre — jamais un fond de section) et sur son **contraste réel** : passer la
paire texte/accent au vérificateur de contraste avant de l'adopter, parce qu'un rose ou un orange
vif sur blanc échoue presque toujours le 4,5:1.

## Mouvement

Contre les signaux #25 (flèche qui glisse), #28 (survol animé partout) et le fondu vers le haut
généralisé.

| Banque | Ce qu'on y trouve |
|---|---|
| [Codrops](https://tympanus.net/codrops/) | la référence : démos d'interaction avec le code et l'explication |
| [Moro](https://moro.davidumoru.me/) | quinze **principes** de mouvement (ressort, anticipation, suivi, décalage) en démos réglables — pour comprendre, pas pour copier |
| [Easings](https://easings.net/) | le vocabulaire des courbes, avec leur allure |
| [cubic-bezier](https://cubic-bezier.com/) | fabriquer sa courbe au lieu de reprendre `ease-in-out` |
| [GSAP Showcase](https://gsap.com/showcase/) | ce que la bibliothèque du loadout permet réellement |
| [Motion](https://motion.dev/) | la doc de `motion/react`, exigée par BONDS à la place de `framer-motion` |
| [UI Movement](https://uimovement.com/) | micro-interactions courtes, par type |
| [LottieFiles](https://lottiefiles.com/) | animations vectorielles prêtes — attention, très reconnaissables |
| [Rive](https://rive.app/community) | animations interactives à états, moins vues que Lottie |

**Le point qui change tout** : une courbe sur mesure est la différence la plus rentable entre une
page qui bouge comme toutes les autres et une page qui a une sensation propre. Deux ou trois
courbes tenues sur tout le site, jamais une par composant.

## Icônes

Contre le signal #6 (Lucide/Heroicons posées telles quelles).

| Banque | Caractère |
|---|---|
| [Phosphor](https://phosphoricons.com/) | six graisses, ton doux — le premier choix de BONDS |
| [Tabler](https://tabler.io/icons) | grille stricte, trait régulier, très complet |
| [Iconoir](https://iconoir.com/) | trait fin, peu vue |
| [Remix Icon](https://remixicon.com/) | versions pleine et ligne cohérentes |
| [Lucide](https://lucide.dev/) | l'omniprésente — **seulement si personnalisée** (graisse, taille, détail) |
| [SVG Repo](https://www.svgrepo.com/) | fonds très large, licences à vérifier une par une (refuse les robots) |

Un jeu d'icônes par projet, jamais deux mélangés : c'est l'incohérence qui se voit, pas le choix.

## Texture, grain et fond

Contre les signaux #22 (orbes floues), #23 (trame de points) et le fond blanc pur.

### Dix matières contre l'écran plat

Relevées le 2026-11-11 sur un reel envoyé par Hugo, « How to make your design feel less flat ».
C'est une liste **positive** : les signaux disent ce qu'il faut fuir, celle-ci dit par quoi
remplacer. Toutes se font en CSS ou avec une seule image, et aucune n'exige de bibliothèque.

| Matière | Ce que c'est | Où ça marche | Le piège |
|---|---|---|---|
| **Dégradé thermique** | la palette d'une caméra infrarouge : bleu profond, magenta, orange, jaune | fond de hero, visualisation de données | c'est le n°1 déguisé si on l'étale partout ; une seule zone |
| **Grille de plan** | lignes fines régulières et cotes, comme un plan d'ingénieur | fond technique, page produit, schéma | la trame de points du n°23 en est la version paresseuse : ici les lignes portent des repères, elles ne décorent pas |
| **Rides d'eau** | réfraction et caustiques sur une surface liquide | image de fond, en-tête de section | coûteux en WebGL ; une image suffit presque toujours |
| **Graphite moucheté** | gris minéral avec un grain visible et des éclats clairs | fond sombre, cartes, surfaces neutres | le grain doit se voir à 100 % et disparaître à 50 % ; au-delà, c'est du bruit |
| **Verre cannelé** | verre strié qui déforme ce qu'il y a derrière | panneau devant une image, en-tête | ce n'est pas le verre liquide du n°8 : il déforme au lieu de flouter, et il a une direction |
| **Lignes de niveau** | courbes topographiques emboîtées | fond de section, séparateur, motif de marque | vite décoratif ; les faire dériver d'une vraie donnée quand c'est possible |
| **Dégradé grainé** | un dégradé doux plus un grain qui casse les bandes | fond de carte, hero sobre | **le remède au banding** d'un dégradé plat, et la version honnête du n°1 |
| **Paysage monochrome** | une photo de paysage ramenée à une seule teinte | image de hero, fond de pied de page | la photo doit être spécifique au produit, sinon c'est le n°37 en version colorée |
| **Texture d'herbe** | matière végétale dense, vue de près | produit naturel, environnement, alimentaire | hors sujet partout ailleurs ; une texture doit parler du métier |
| **Ombre douce** | une ombre large, à une seule direction, très diffuse | poser un élément sur son fond | l'opposé du n°5 : une ombre qui pose, pas six ombres qui empilent |

**La règle qui va avec** : une seule de ces matières par page, sur une seule zone. Deux matières
se battent exactement comme deux accents (voir la règle des deux bases plus bas), et une matière
étalée sur tout un fond redevient le décor générique qu'on cherchait à fuir.

| Banque | Ce qu'on y trouve |
|---|---|
| [Transparent Textures](https://www.transparenttextures.com/) | grains et trames discrets en superposition — l'alternative honnête à l'orbe floue |
| [CSS Pattern](https://css-pattern.com/) | motifs en CSS pur, sans image |
| [Hero Patterns](https://heropatterns.com/) | motifs SVG — **la trame de points en vient**, donc à utiliser contre le courant |
| [Haikei](https://haikei.app/) | formes et vagues génératives — même réserve : c'est un générateur de défauts si on prend le premier résultat |

**À lire comme un avertissement** : ces outils produisent aussi du vibecodé. Un grain de papier à
3 % d'opacité donne une matière ; une vague violette en bas de section donne un site généré de
2024. La texture se justifie par l'identité (papier, béton, carbone pour du detailing), jamais par
l'envie de remplir.

## 3D, shaders et matière

| Banque | Licence |
|---|---|
| [Three.js examples](https://threejs.org/examples/) | la base de départ de toute scène du loadout |
| [Poly Haven](https://polyhaven.com/) | **CC0** : HDRI, textures scannées, modèles — aucune contrainte d'usage |
| [ambientCG](https://ambientcg.com/) | **CC0** : plus de 2 000 matériaux PBR |
| [Poly Pizza](https://poly.pizza/) | modèles low-poly, licences indiquées par objet |
| [Shadertoy](https://www.shadertoy.com/) | shaders — source d'apprentissage (refuse les robots) |

CC0 veut dire aucune attribution requise. Pour tout le reste, vérifier objet par objet et créditer :
la règle de crédit de BONDS s'applique aux textures comme aux photos.

## Images

| Banque | Réserve |
|---|---|
| [Unsplash](https://unsplash.com/) | refuse les robots ; immense, et **immédiatement reconnaissable** |
| [Pexels](https://www.pexels.com/) | refuse les robots ; même réserve |

**C'est la catégorie où une banque nuit.** La photo de stock est un signal vibecodé à part entière :
l'équipe souriante en réunion, le bureau trop rangé, la poignée de main. Pour un client réel, trois
photos qu'il a prises lui-même valent mieux que trente images parfaites — et BONDS exige de toute
façon un crédit sous chaque image qui n'est pas de l'auteur. Demander les photos avant d'aller en
chercher.

## Primitives accessibles — le comportement, pas l'apparence

| Banque | Usage |
|---|---|
| [Radix Primitives](https://www.radix-ui.com/primitives) | comportement et accessibilité sans style — ce que BONDS impose |
| [Headless UI](https://headlessui.com/) | même principe, écosystème Tailwind |
| [Ariakit](https://ariakit.org/) | alternative, motifs ARIA documentés |

**La distinction qui compte** : on prend ces bibliothèques pour le clavier, le focus et les rôles
ARIA — qu'il serait long et risqué de refaire — et **jamais** pour leur apparence. Une page faite
de composants pré-stylés est exactement ce que `anti-ui-slop` relève.

## Pièges

- **Le pastiche.** Une référence suivie de trop près se reconnaît, et elle vieillit à la date de
  la référence. Trois sources, et on nomme ce qu'on prend.
- **La mode comme différenciation.** Ce qui est en tête d'Awwwards aujourd'hui est le signal
  vibecodé de l'an prochain. Les galeries servent à voir large, pas à suivre.
- **Les générateurs.** Dégradés, blobs, vagues, trames : ils produisent le défaut encore plus vite
  que Tailwind. Un générateur ne remplace pas une intention.
- **Le secteur.** Chercher « detailing » sur une galerie de SaaS donne un site de SaaS pour un
  artisan. Chercher la **structure** qu'on veut (une page de service, une preuve avant/après), pas
  le métier.
- **Les liens pourrissent.** Ce répertoire est daté. Un lien qui ne répond plus se retire ou se
  remplace, il ne se laisse pas dans un livrable client — c'est la règle R88.
