/* DynamiteOrbit.ai — the interface board of the Rover, written by tools/gen_demo_rover_board.mjs : a fictitious mechatronic example, from its
   functions to its copper, in the .dwiz format. Do not edit by hand : change the tool and run it again. */

export const DEMO_ROVER_BOARD = `dwiz board/1 RVR-PCBA "Carte d'interface du Rover"
# DynamiteOrbit.ai — fichier .dwiz : une instruction par ligne, « # » commente, les lignes en retrait précisent la ligne du dessus.

# Pourquoi — les fonctions que la carte remplit
description <<<
Relie le Rover à son ordinateur de bord : elle protège la batterie 2S et en tire le 5 V de l'ordinateur et des capteurs, commande l'ESC et le servo de direction, lit le codeur de roue, la centrale inertielle, le capteur de distance avant, le pare-chocs et l'arrêt d'urgence, mesure la tension et le courant de la batterie — celui du moteur, pour l'essentiel —, et parle en UART à l'ordinateur de bord. Un exemple fictif, fait des blocs de la plateforme.
>>>
revision A
function F1 parent=null kind=principale name="Alimenter la carte et l'ordinateur de bord à partir de la batterie 2S"
  block=null
  criterion name="Tension d'entrée" level="6,0 à 8,4 V (Li-ion 2S, 7,4 V nominal)" flex=F0
  criterion name=Rails
    level="5 V 3,5 A : 3 A pour l'ordinateur de bord (l'alimentation recommandée pour un Raspberry Pi 4, documentation de Raspberry Pi lue le 30 novembre 2026), 0,5 A pour la carte et ses capteurs — 70 % de la classe de 5 A du régulateur ; 3,3 V 0,3 A (logique)"
    flex=F1
  criterion name="Courant d'entrée"
    level="3 A : 2,6 A à 7,4 V, 2,9 A à 6,8 V (l'arrêt de batterie faible du logiciel), rendement de 90 % supposé"
    flex=F1
  criterion name=Protection level="fusible, inversion de polarité, surtension" flex=F0
function F2 parent=null kind=principale name="Calculer et commander le véhicule en temps réel" block=null
  criterion name=Microcontrôleur level="MSPM0G3507, LQFP48, SWD" flex=F1
  criterion name=Commande level="deux impulsions de 50 Hz sur une même minuterie (TIMA1)" flex=F1
function F3 parent=null kind=principale name="Dialoguer avec l'ordinateur de bord" block=null
  criterion name=Liaison level="UART 3,3 V, 115 200 bit/s (exemple)" flex=F1
  criterion name="Alimentation de l'ordinateur"
    level="5 V 3 A, sur le même connecteur : deux contacts de 2 A pour le +5 V, deux pour la masse" flex=F1
function F4 parent=null kind=principale name="Commander la traction et la direction" block=null
  criterion name=Impulsion level="1 à 2 ms toutes les 20 ms, neutre à 1,5 ms" flex=F0
  criterion name=Démarrage level="aucune impulsion tant que le microcontrôleur démarre" flex=F0
  criterion name=Servo level="alimenté par le BEC de l'ESC (6 V), passé par la carte" flex=F1
function F5 parent=null kind=principale name="Mesurer la tension et le courant de la batterie" block=null
  criterion name=Tension level="6 à 8,4 V, résistances à 1 %" flex=F1
  criterion name=Courant
    level="jusqu'à 25 A, shunt dans le fil négatif de la batterie (hors carte) : tout le courant du Rover" flex=F1
function F6 parent=null kind=principale name="Mesurer le mouvement du véhicule" block=null
  criterion name="Centrale inertielle" level="6 axes, I²C 400 kHz" flex=F1
  criterion name="Vitesse de roue" level="codeur en quadrature A, B et index Z, sur TIMG8 (QEI)" flex=F1
function F7 parent=null kind=principale name="Voir l'obstacle devant le véhicule" block=null
  criterion name=Capteur level="distance infrarouge à sortie analogique, alimenté en 5 V" flex=F1
  criterion name="Fil coupé" level="lu 0 V : le logiciel le reconnaît" flex=F0
function F8 parent=null kind=principale name="Arrêter le véhicule en sécurité" block=null
  criterion name="Arrêt d'urgence"
    level="deux pôles NC : l'un est lu par le logiciel, qui freine ; l'autre coupe l'ESC par son relais après une temporisation (freiner, puis couper — v0.286.0)"
    flex=F0
  criterion name=Coupure
    level="matérielle, 0,41 s typique après l'appui (0,29 à 0,78 s selon le seuil du MOSFET), même si le logiciel ne fait rien — après le freinage, 0,2 s au plus depuis 0,9 m/s"
    flex=F0
  criterion name=Pare-chocs level="deux microrupteurs NC en série" flex=F0
  criterion name="Fil coupé" level="lu comme un arrêt" flex=F0
function F9 parent=null kind=principale name="Signaler l'état" block=null
  criterion name=Témoins level="vert : en marche ; rouge : défaut" flex=F1
  criterion name=Avertisseur level="audible à 1 m" flex=F2
function F10 parent=null kind=principale name="Être testable et programmable" block=null
  criterion name=Accès level="connecteur SWD, points de test sur les rails et les impulsions" flex=F1
function F11 parent=null kind=contrainte name="Tenir dans le boîtier électronique du Rover" block=null
  criterion name=Carte level="100 × 72 mm, quatre trous M3, quatre couches" flex=F1
function F1.1 parent=F1 kind=technique name="Recevoir l'alimentation 7,4 V, 3 A" block=B1 auto=true
  criteria = []
function F1.2 parent=F1 kind=technique
  name="Protéger l'entrée 7,4 V contre l'inversion, la surtension et le court-circuit" block=B2 auto=true
  criteria = []
function F1.3 parent=F1 kind=technique name="Abaisser 7,4 V vers 5 V, 3,5 A" block=B3 auto=true
  criteria = []
function F1.4 parent=F1 kind=technique name="Réguler 5 V vers 3,3 V, 0,3 A, sans bruit de découpage" block=B4 auto=true
  criteria = []
function F2.1 parent=F2 kind=technique name="Calculer et piloter : microcontrôleur 32 bits, 48 broches" block=B5
  auto=true
  criteria = []
function F3.1 parent=F3 kind=technique name="Raccorder un faisceau : +5V,+5V,GND,GND,UART_TX,UART_RX" block=B6
  auto=true
  criteria = []
function F4.1 parent=F4 kind=technique name="Commander ESC par une impulsion de 1 à 2 ms toutes les 20 ms" block=B7
  auto=true
  criteria = []
function F4.2 parent=F4 kind=technique name="Commander SERVO par une impulsion de 1 à 2 ms toutes les 20 ms" block=B8
  auto=true
  criteria = []
function F5.1 parent=F5 kind=technique name="Mesurer la tension du bus 7,4 V" block=B9 auto=true
  criteria = []
function F5.2 parent=F5 kind=technique name="Mesurer le courant jusqu'à 25 A" block=B10 auto=true
  criteria = []
function F5.3 parent=F5 kind=technique name="Raccorder un faisceau : SHUNT_P,SHUNT_N" block=B11 auto=true
  criteria = []
function F6.1 parent=F6 kind=technique name="Mesurer l'accélération et la rotation (6 axes, I²C)" block=B12 auto=true
  criteria = []
function F6.2 parent=F6 kind=technique name="Lire le codeur ou les capteurs Hall du moteur (3 voies)" block=B13
  auto=true
  criteria = []
function F7.1 parent=F7 kind=technique name="Amplifier le signal DIST (gain 1) et le filtrer à 100 Hz" block=B14
  auto=true
  criteria = []
function F7.2 parent=F7 kind=technique name="Raccorder un faisceau : +5V,GND,DIST_IN" block=B15 auto=true
  criteria = []
function F8.1 parent=F8 kind=technique name="Lire le contact BUMPER (contact sec vers la masse)" block=B16 auto=true
  criteria = []
function F8.2 parent=F8 kind=technique name="Lire le contact ESTOP (contact sec vers la masse)" block=B17 auto=true
  criteria = []
function F8.3 parent=F8 kind=technique name="Couper ESC 400 ms après l'ouverture du pôle ESTOP_PWR" block=B18 auto=true
  criteria = []
function F9.1 parent=F9 kind=technique name="Signaler l'état par une DEL verte" block=B19 auto=true
  criteria = []
function F9.2 parent=F9 kind=technique name="Signaler l'état par une DEL rouge" block=B20 auto=true
  criteria = []
function F9.3 parent=F9 kind=technique name="Avertir par un signal sonore" block=B21 auto=true
  criteria = []
function F10.1 parent=F10 kind=technique name="Programmer et déboguer le microcontrôleur" block=B22 auto=true
  criteria = []
function F10.2 parent=F10 kind=technique name="Rendre la carte testable et plaçable en machine" block=B23 auto=true
  criteria = []

# Comment — un bloc de circuit par fonction
block B1 conn_power name="Bornier d'alimentation" function=F1.1 zone=[1.5, 54, 13.5, 16.5]
  connect={VIN: +7V4_IN, GND: GND}
  params v=7.4 i=3
block B2 input_protection name="Protection d'entrée" function=F1.2 zone=[1.5, 33, 48, 20.5]
  connect={IN: +7V4_IN, OUT: +7V4, GND: GND}
  params v=7.4 i=3 surge=0 vmax=0
block B3 buck name="Régulateur abaisseur" function=F1.3 zone=[21, 10.5, 28, 22.5]
  connect={VIN: +7V4, VOUT: +5V, GND: GND}
  params vin=7.4 vout=5 iout=3.5 ripple=30 vref=0 fsw=0 cin=0
block B4 ldo name="Régulateur linéaire" function=F1.4 zone=[76.5, 35, 12, 25] connect={VIN: +5V, VOUT: +3V3, GND: GND}
  params vin=5 vout=3.3 iout=0.3 en=0
block B5 mcu name=Microcontrôleur function=F2.1 zone=[49.5, 1.5, 23, 25] connect={VDD: +3V3, GND: GND, NRST: RESET_N}
  params pins=48 xtal=0 vdd=3.3 vdda=0 part=mspm0g3507 cl=0 aref=0 rxpin=PA11
block B6 conn_wire name="Connecteur fil à carte" function=F3.1 zone=[1.5, 1.5, 9.5, 31.5]
  connect={P1: +5V, P2: +5V, P3: GND, P4: GND, P5: UART_TX, P6: UART_RX}
  params signals="+5V,+5V,GND,GND,UART_TX,UART_RX" flex=0
block B7 servo_out name="Sortie servo ou ESC" function=F4.1 zone=[11, 1.5, 9.5, 14]
  connect={IN: PWM_A, SIG: ESC_PWM, VLOAD: +6V_BEC, GND: GND}
  params name=ESC pwm=0 vs=6 i=1.5 vdd=3.3
block B8 servo_out name="Sortie servo ou ESC" function=F4.2 zone=[21, 1.5, 19, 8.5]
  connect={IN: PWM_B, SIG: SERVO_PWM, VLOAD: +6V_BEC, GND: GND}
  params name=SERVO pwm=1 vs=6 i=1.5 vdd=3.3
block B9 vbus_sense name="Mesure de la tension du bus" function=F5.1 zone=[40.5, 1.5, 8.5, 8.5]
  connect={VBUS: +7V4, GND: GND, OUT: AIN0}
  params vbus=7.4 vdd=3.3 r2=10 tol=1 r1=0
block B10 shunt name="Mesure de courant par shunt" function=F5.2 zone=[73.5, 12, 12.5, 12.5]
  connect={IN: SHUNT_P, LOAD: SHUNT_N, VDD: +3V3, GND: GND, OUT: AIN1}
  params imax=25 vbus=0 vdd=3.3 ext=1 gain=50 bidir=0 fc=100
block B11 conn_wire name="Connecteur fil à carte" function=F5.3 zone=[73.5, 1.5, 12.5, 10]
  connect={P1: SHUNT_P, P2: SHUNT_N}
  params signals="SHUNT_P,SHUNT_N" flex=0
block B12 imu name="Centrale inertielle" function=F6.1 zone=[59, 26.5, 14, 8]
  connect={VDD: +3V3, GND: GND, SCL: I2C_SCL, SDA: I2C_SDA, INT1: IMU_INT}
  params vdd=3.3 pull=1
block B13 encoder_in name="Entrées de codeur ou de capteurs Hall" function=F6.2 zone=[86.5, 1.5, 12.5, 33]
  connect={A: DIN0, B: DIN1, Z: DIN4, RAW_A: ENC_RAW_A, RAW_B: ENC_RAW_B, RAW_Z: ENC_RAW_Z, VSENS: +5V, VDD: +3V3, GND: GND}
  params vsens=5 vdd=3.3 fc=150 name=ENC
block B14 amp name="Amplificateur et filtre" function=F7.1 zone=[76.5, 60.5, 12, 10]
  connect={IN: DIST_IN, OUT: AIN2, VDD: +3V3, GND: GND}
  params gain=1 fc=100 vdd=3.3 name=DIST pd=1
block B15 conn_wire name="Connecteur fil à carte" function=F7.2 zone=[89, 35, 10, 17]
  connect={P1: +5V, P2: GND, P3: DIST_IN}
  params signals="+5V,GND,DIST_IN" flex=0
block B16 contact_in name="Entrée de contact sec" function=F8.1 zone=[89, 52.5, 10, 18.5]
  connect={KEY: BUMPER_IN, VDD: +3V3, GND: GND, OUT: DIN2}
  params vdd=3.3 name=BUMPER nc=1
block B17 contact_in name="Entrée de contact sec" function=F8.2 zone=[49.5, 64, 26.5, 7]
  connect={KEY: ESTOP_IN, VDD: +3V3, GND: GND, OUT: DIN3}
  params vdd=3.3 name=ESTOP nc=1
block B18 delay_off name="Coupure retardée (freiner, puis couper)" function=F8.3 zone=[15.5, 54, 33.5, 16.5]
  connect={VIN: +5V, FEED: ESTOP_PWR_FEED, POLE: ESTOP_PWR_IN, OUT: ESC_RELAY, GND: GND}
  params name=ESC pole=ESTOP_PWR delay=400 vin=5 vcoil=5 i=0.08
block B19 led name="Témoin lumineux" function=F9.1 zone=[49.5, 26.5, 4, 8] connect={IN: LED_STATUS, GND: GND}
  params v=3.3 i=2 color=verte vf=0
block B20 led name="Témoin lumineux" function=F9.2 zone=[54.5, 26.5, 4, 8] connect={IN: LED_FAULT, GND: GND}
  params v=3.3 i=2 color=rouge vf=0
block B21 buzzer name="Avertisseur sonore" function=F9.3 zone=[49.5, 35, 26.5, 28.5]
  connect={VCC: +5V, IN: DOUT0, GND: GND}
  params v=5 magnetic=0
block B22 conn_swd name="Connecteur de programmation" function=F10.1 zone=[73.5, 25, 12.5, 9]
  connect={VREF: +3V3, SWDIO: SWDIO, SWCLK: SWCLK, NRST: RESET_N, GND: GND}
  params vdd=3.3 smd=0
block B23 test name="Points de test et mires" function=F10.2 zone=[11, 16, 9.5, 17]
  connect={T1: +7V4, T2: +5V, T3: +3V3, T4: GND, T5: ESC_PWM, T6: SERVO_PWM}
  params nets="+7V4,+5V,+3V3,GND,ESC_PWM,SERVO_PWM" fiducials=3

# Avec quoi — les composants, et les nets qui les relient
part J1 J-TB-2-3.5 value="7,4 V" block=B1 at=[3.5, 60.75] rot=0 side=top local=J role="Entrée d'alimentation" edge=true
part F1 F-1206 value="5 A rapide" block=B2 at=[5.25, 48.25] rot=270 side=top local=F
  role="Coupe en cas de court-circuit"
part Q1 Q-PMOS-DPAK value="" block=B2 at=[21.25, 45] rot=90 side=top local=Q role="Bloque si la polarité est inversée"
  near=F1
part R1 R-0603 value="100 kΩ" block=B2 at=[18, 38.25] rot=180 side=top local=RG role="Tire la grille à la masse"
  near=Q1
part D1 D-TVS-SMB value="12 V" block=B2 at=[23.5, 37] rot=180 side=top local=TVS role="Écrête les surtensions"
part C1 CE-D8 value="100 µF 16 V" block=B2 at=[12.5, 45] rot=90 side=top local=CB role="Réservoir d'entrée"
part C2 C-1206 value="1 µF 100 V" block=B2 at=[6.25, 43.25] rot=90 side=top local=C role="Découplage haute fréquence"
  near=C1
part U1 U-BUCK-SOIC8-EP value="" block=B3 at=[26.25, 26.75] rot=270 side=top local=U role="Découpe la tension d'entrée"
part L1 L-6060 value="4,7 µH" block=B3 at=[27.25, 19] rot=270 side=top local=L role="Lisse le courant" near=U1
part C3 C-1210 value="10 µF 16 V" block=B3 at=[31.75, 29.5] rot=0 side=top local=CIN
  role="Fournit le courant pulsé d'entrée" pin="2" near=U1
part C4 C-1206 value="100 nF 100 V" block=B3 at=[31.75, 26.25] rot=0 side=top local=CHF
  role="Découplage haute fréquence de l'entrée" pin="2" near=U1
part C5 C-1206 value="22 µF 10 V" block=B3 at=[27.25, 12.75] rot=270 side=top local=COUT1 role="Filtre la sortie"
  near=L1
part C6 C-1206 value="22 µF 10 V" block=B3 at=[24.25, 12.75] rot=270 side=top local=COUT2 role="Filtre la sortie"
  near=L1
part C7 C-0603 value="100 nF" block=B3 at=[31, 23.75] rot=180 side=top local=CBST
  role="Alimente le transistor côté haut" near=U1
part R2 R-0603 value="52,3 kΩ 1 %" block=B3 at=[22.25, 23] rot=90 side=top local=RFB1
  role="Pont de contre-réaction, haut" near=U1
part R3 R-0603 value="10 kΩ 1 %" block=B3 at=[22.25, 26.5] rot=90 side=top local=RFB2
  role="Pont de contre-réaction, bas" near=U1
part R4 R-0603 value="100 kΩ" block=B3 at=[26, 31.75] rot=180 side=top local=REN
  role="Valide le régulateur dès la mise sous tension" near=U1
part C8 C-0603 value="10 nF" block=B3 at=[22.25, 30] rot=270 side=top local=CSS role="Démarrage progressif" near=U1
part R5 R-0603 value="10 kΩ" block=B3 at=[22.75, 19.5] rot=270 side=top local=RC role="Compensation de la boucle"
  near=U1
part C9 C-0603 value="4,7 nF" block=B3 at=[31.75, 21] rot=90 side=top local=CC role="Compensation de la boucle" near=U1
part U2 U-LDO-SOT223 value="3,3 V" block=B4 at=[85, 42.5] rot=90 side=top local=U role="Régule la tension"
part C10 C-0603 value="1 µF 16 V" block=B4 at=[85, 36.75] rot=180 side=top local=CIN role="Stabilise l'entrée" near=U2
part C11 C-0805 value="10 µF 16 V" block=B4 at=[81.25, 36.5] rot=180 side=top local=COUT role="Stabilise la sortie"
  near=U2
part U3 U-MCU-MSPM0-LQFP48 value=MSPM0G3507SPTR block=B5 at=[57.25, 18.75] rot=270 side=top local=U
  role="Calcule, mesure, commande et communique" nc=[PA2, PA14, PA21, PA23, PA28, PA31, OSC_IN, OSC_OUT]
part C12 C-0603 value="100 nF" block=B5 at=[57, 25.25] rot=180 side=top local=CD1 role="Découplage de VDD (broche 6)"
  pin="6" near=U3
part C13 C-0805 value="10 µF" block=B5 at=[60.75, 25.5] rot=180 side=top local=CB
  role="Réserve de VDD (fiche : 10 µF et 0,1 µF)" near=U3
part C14 C-0603 value="470 nF" block=B5 at=[63.75, 22.5] rot=90 side=top local=CC
  role="VCORE (broche 48) : 0,47 µF, la fiche" pin="48" near=U3
part R6 R-0603 value="47 kΩ" block=B5 at=[53.5, 25.25] rot=0 side=top local=RR role="NRST tirée à VDD (fiche : 47 kΩ)"
  near=U3
part C15 C-0603 value="10 nF" block=B5 at=[50.75, 23] rot=90 side=top local=CR role="Filtre de NRST (fiche : 10 nF)"
  near=U3
part R7 R-0603 value="10 kΩ" block=B5 at=[57.5, 12.25] rot=180 side=top local=RBSL
  role="PA18 tenue basse : le chargeur (BSL) ne démarre pas tout seul" near=U3
part J2 J-WTB-6 value="" block=B6 at=[2.25, 25.75] rot=90 side=top local=J role="Liaison vers le faisceau" edge=true
  nc=[]
part J3 J-HDR-1x03 value="" block=B7 at=[15, 1.27] rot=180 side=top local=J
  role="Vers ESC : 1 = impulsion, 2 = +, 3 = masse (l'ordre des fiches de servo)" edge=true
part R8 R-0603 value="1 kΩ" block=B7 at=[19, 4.25] rot=180 side=top local=RS
  role="Limite le courant si le fil d'impulsion touche le + ou la masse" near=J3
part R9 R-0603 value="47 kΩ" block=B7 at=[19.75, 7] rot=90 side=top local=RPD
  role="Tient la ligne à 0 pendant le démarrage : aucune impulsion, l'ESC ne s'arme pas" near=R8
part J4 J-HDR-1x03 value="" block=B8 at=[25, 1.27] rot=180 side=top local=J
  role="Vers SERVO : 1 = impulsion, 2 = +, 3 = masse (l'ordre des fiches de servo)" edge=true
part R10 R-0603 value="1 kΩ" block=B8 at=[31, 2.25] rot=180 side=top local=RS
  role="Limite le courant si le fil d'impulsion touche le + ou la masse" near=J4
part R11 R-0603 value="47 kΩ" block=B8 at=[31.75, 5] rot=90 side=top local=RPD
  role="Tient la ligne à 0 pendant le démarrage : aucune impulsion, l'ESC ne s'arme pas" near=R10
part R12 R-0805 value="21,5 kΩ 1 %" block=B9 at=[46.75, 9] rot=0 side=top local=R1 role="Haut du pont diviseur"
part R13 R-0603 value="10 kΩ 1 %" block=B9 at=[47.75, 6] rot=270 side=top local=R2 role="Bas du pont diviseur" near=R12
part C16 C-0603 value="100 nF" block=B9 at=[45.75, 6] rot=270 side=top local=C
  role="Filtre et réservoir du convertisseur" near=R13
part U4 U-CSA-SOT23-5 value="gain 50" block=B10 at=[78.5, 20.25] rot=0 side=top local=U
  role="Amplifie la tension du shunt hors carte"
part C17 C-0603 value="100 nF" block=B10 at=[78.5, 23.25] rot=180 side=top local=C role=Découplage near=U4
part R14 R-0603 value="10 Ω" block=B10 at=[77.25, 16.5] rot=90 side=top local=RP role="Filtre différentiel d'entrée"
  near=U4
part R15 R-0603 value="10 Ω" block=B10 at=[79.75, 16.5] rot=90 side=top local=RN role="Filtre différentiel d'entrée"
  near=U4
part C18 C-0603 value="100 nF" block=B10 at=[81.75, 19] rot=90 side=top local=CD role="Filtre différentiel d'entrée"
  near=U4
part R16 R-0603 value="1 kΩ" block=B10 at=[75.25, 20.5] rot=270 side=top local=RF role="Filtre de sortie" near=U4
part C19 C-0603 value="1,5 µF" block=B10 at=[75.25, 17] rot=270 side=top local=CF role="Filtre de sortie" near=R16
part J5 J-WTB-2 value="" block=B11 at=[79.75, 2.25] rot=0 side=top local=J role="Liaison vers le faisceau" edge=true
  nc=[]
part U5 U-IMU-LGA14 value="" block=B12 at=[60.75, 28.5] rot=90 side=top local=U role="Accéléromètre et gyromètre"
  nc=[INT2]
part C20 C-0603 value="100 nF" block=B12 at=[63.75, 28.5] rot=90 side=top local=CV role=Découplage near=U5
part C21 C-0603 value="100 nF" block=B12 at=[62, 31.25] rot=0 side=top local=CIO role="Découplage des entrées-sorties"
  near=U5
part R17 R-0603 value="4,7 kΩ" block=B12 at=[60.5, 33.25] rot=180 side=top local=RSCL role="Rappel de l'horloge I²C"
  near=U5
part R18 R-0603 value="4,7 kΩ" block=B12 at=[65.75, 28] rot=90 side=top local=RSDA role="Rappel des données I²C"
  near=U5
part J6 J-WTB-5 value="" block=B13 at=[97.75, 16.75] rot=270 side=top local=J
  role="Vers le codeur ou les capteurs Hall" edge=true
part R19 R-0603 value="4,7 kΩ" block=B13 at=[93.5, 17.25] rot=0 side=top local=RPA
  role="Rappel de la voie A (sorties à collecteur ouvert)" near=J6
part R20 R-0603 value="1 kΩ" block=B13 at=[93.5, 15.25] rot=180 side=top local=RSA role="Protège l'entrée A" near=J6
part C22 C-0603 value="1 nF" block=B13 at=[93.5, 13.25] rot=0 side=top local=CA role="Filtre la voie A" near=R20
part R21 R-0603 value="4,7 kΩ" block=B13 at=[93.5, 19.25] rot=0 side=top local=RPB
  role="Rappel de la voie B (sorties à collecteur ouvert)" near=J6
part R22 R-0603 value="1 kΩ" block=B13 at=[93.5, 11.25] rot=180 side=top local=RSB role="Protège l'entrée B" near=J6
part C23 C-0603 value="1 nF" block=B13 at=[90.75, 12] rot=90 side=top local=CB role="Filtre la voie B" near=R22
part R23 R-0603 value="4,7 kΩ" block=B13 at=[96.5, 9.25] rot=0 side=top local=RPZ
  role="Rappel de la voie Z (sorties à collecteur ouvert)" near=J6
part R24 R-0603 value="1 kΩ" block=B13 at=[93, 9.25] rot=180 side=top local=RSZ role="Protège l'entrée Z" near=J6
part C24 C-0603 value="1 nF" block=B13 at=[89.5, 9.25] rot=180 side=top local=CZ role="Filtre la voie Z" near=R24
part U6 U-OPAMP-SOT23-5 value="" block=B14 at=[78.25, 62.5] rot=270 side=top local=U
  role="Amplifie sans charger la source"
part R25 R-0603 value="10 kΩ" block=B14 at=[78.5, 65.75] rot=180 side=top local=RIN role="Filtre d'entrée" near=U6
part C25 C-0603 value="150 nF" block=B14 at=[81.25, 65.5] rot=270 side=top local=CIN role="Filtre d'entrée" near=U6
part C26 C-0603 value="100 nF" block=B14 at=[81.25, 62] rot=90 side=top local=C role=Découplage pin="5" near=U6
part R26 R-0603 value="100 kΩ" block=B14 at=[78.5, 67.75] rot=180 side=top local=RPD
  role="Tient l'entrée à 0 V si le fil du capteur est coupé : une lecture sûre, pas flottante" near=R25
part J7 J-WTB-3 value="" block=B15 at=[97.75, 39.25] rot=90 side=top local=J role="Liaison vers le faisceau" edge=true
  nc=[]
part J8 J-WTB-2 value="" block=B16 at=[97.75, 55.75] rot=270 side=top local=J
  role="Vers le contact BUMPER : 1 = contact, 2 = masse" edge=true
part R27 R-0603 value="2,2 kΩ" block=B16 at=[93.5, 57.25] rot=0 side=top local=RP
  role="Rappel : contact ouvert, l'entrée lit 1" near=J8
part R28 R-0603 value="1 kΩ" block=B16 at=[93.5, 55.25] rot=180 side=top local=RS
  role="Protège l'entrée du microcontrôleur (décharge, fil qui touche un rail)" near=J8
part C27 C-0603 value="100 nF" block=B16 at=[93.5, 53.25] rot=0 side=top local=C
  role="Filtre les rebonds et les parasites du câble" near=R28
part J9 J-WTB-2 value="" block=B17 at=[72.75, 69.75] rot=0 side=top local=J
  role="Vers le contact ESTOP : 1 = contact, 2 = masse" edge=true
part R29 R-0603 value="2,2 kΩ" block=B17 at=[73, 66.25] rot=180 side=top local=RP
  role="Rappel : contact ouvert, l'entrée lit 1" near=J9
part R30 R-0603 value="1 kΩ" block=B17 at=[70.25, 65.5] rot=270 side=top local=RS
  role="Protège l'entrée du microcontrôleur (décharge, fil qui touche un rail)" near=J9
part C28 C-0603 value="100 nF" block=B17 at=[68.25, 65.5] rot=90 side=top local=C
  role="Filtre les rebonds et les parasites du câble" near=R30
part J10 J-WTB-2 value="" block=B18 at=[32.25, 69.75] rot=0 side=top local=J1
  role="Vers le pôle ESTOP_PWR de l'arrêt d'urgence (NC) : 1 = 5 V vers le pôle, 2 = retour du pôle" edge=true
part F2 F-PTC-1210 value="50 mA" block=B18 at=[26.25, 68.5] rot=0 side=top local=FP
  role="Un fil du pôle qui touche la masse ne fait pas tomber le rail : le fusible réarmable s'ouvre" near=J10
part R31 R-0603 value="4,7 kΩ" block=B18 at=[33.25, 65.5] rot=270 side=top local=RW
  role="Courant de mouillage du contact ; tient la ligne à 0 V quand le pôle s'ouvre" near=J10
part R32 R-0603 value="1 kΩ" block=B18 at=[31.25, 65.5] rot=270 side=top local=RC
  role="Charge le condensateur : limite l'appel de courant dans le contact" near=J10
part D2 D-SIG-SOD123 value="" block=B18 at=[31, 61.25] rot=90 side=top local=D
  role="Le condensateur ne se vide pas dans le câble : seulement dans RD — une diode de signal, qui fuit des nanoampères (une Schottky en fuit des dizaines de microampères et raccourcirait la temporisation)"
  near=R32
part C29 C-0805 value="2,2 µF 25 V" block=B18 at=[31.75, 57.5] rot=0 side=top local=CT
  role="Temporisation : le temps de freiner avant la coupure" near=D2
part R33 R-0603 value="240 kΩ 1 %" block=B18 at=[31.5, 55.25] rot=0 side=top local=RD
  role="Décharge le condensateur : fixe la temporisation" near=C29
part R34 R-0603 value="100 Ω" block=B18 at=[28, 55.25] rot=180 side=top local=RG role="Limite le courant de grille"
  near=Q2
part Q2 Q-NMOS-SOT23 value="" block=B18 at=[20.75, 64.75] rot=90 side=top local=Q
  role="Tient la bobine du relais de ESC tant que la grille est au-dessus du seuil" near=J11
part D3 D-SCH-SOD123 value="" block=B18 at=[25.25, 65.5] rot=180 side=top local=DF
  role="Roue libre de la bobine du relais" near=Q2
part J11 J-WTB-2 value="" block=B18 at=[18.75, 69.75] rot=0 side=top local=J2
  role="Vers la bobine du relais d'alimentation de ESC (hors carte) : 1 = +, 2 = −" edge=true
part D4 LED-0603 value=verte block=B19 at=[51.25, 28] rot=90 side=top local=D role=Témoin
part R35 R-0603 value="680 Ω" block=B19 at=[52, 30.75] rot=180 side=top local=R role="Fixe le courant" near=D4
part D5 LED-0603 value=rouge block=B20 at=[56.25, 28] rot=90 side=top local=D role=Témoin
part R36 R-0603 value="680 Ω" block=B20 at=[56, 30.75] rot=0 side=top local=R role="Fixe le courant" near=D5
part BZ1 BZ-12 value="" block=B21 at=[67.25, 43.75] rot=180 side=top local=BZ role="Avertisseur piézo"
part Q3 Q-NMOS-SOT23 value="" block=B21 at=[58.75, 43.75] rot=0 side=top local=Q role="Commute l'avertisseur" near=BZ1
part R37 R-0603 value="1 kΩ" block=B21 at=[74.75, 44] rot=90 side=top local=RD
  role="Décharge la capacité du piézo à chaque période" near=BZ1
part R38 R-0603 value="100 Ω" block=B21 at=[55.75, 43.5] rot=90 side=top local=RG role="Limite le courant de grille"
  near=Q3
part R39 R-0603 value="100 kΩ" block=B21 at=[58, 46.75] rot=0 side=top local=RPD role="Silence pendant le démarrage"
  near=Q3
part J12 J-SWD-2x05 value="" block=B22 at=[77.25, 27] rot=180 side=top local=J
  role="Liaison avec la sonde de programmation" nc=["6", "7", "8"]
part TP1 TP-1.0 value=+7V4 block=B23 at=[19.75, 28.75] rot=0 side=top local=TP1 role="Accès de mesure à +7V4"
part TP2 TP-1.0 value=+5V block=B23 at=[19.75, 22.25] rot=0 side=top local=TP2 role="Accès de mesure à +5V"
part TP3 TP-1.0 value=+3V3 block=B23 at=[19.75, 24.75] rot=0 side=top local=TP3 role="Accès de mesure à +3V3"
part TP4 TP-1.0 value=GND block=B23 at=[19.75, 26.75] rot=0 side=top local=TP4 role="Accès de mesure à GND"
part TP5 TP-1.0 value=ESC_PWM block=B23 at=[17.75, 16.75] rot=0 side=top local=TP5 role="Accès de mesure à ESC_PWM"
part TP6 TP-1.0 value=SERVO_PWM block=B23 at=[19.75, 16.75] rot=0 side=top local=TP6 role="Accès de mesure à SERVO_PWM"
part FID1 FID-1.0 value="" block=B23 at=[9, 3] rot=0 side=top local=FID1 role="Repère optique de placement" corner=1
part FID2 FID-1.0 value="" block=B23 at=[91, 3] rot=0 side=top local=FID2 role="Repère optique de placement" corner=2
part FID3 FID-1.0 value="" block=B23 at=[9, 69] rot=0 side=top local=FID3 role="Repère optique de placement" corner=3
net +7V4_IN class=power voltage=7.4 current=3 pins=[J1.1, F1.1]
net GND class=ground voltage=0 current=3.5
  pins=[J1.2, R1.2, D1.A, C1.-, C2.2, U1.GND, C3.2, C4.2, C5.2, C6.2, R3.2, C8.2, C9.2, U2.GND, C10.2, C11.2, U3.VSS, C12.2, C13.2, C14.2, C15.2, R7.2, J2.3, J2.4, J3.3, R9.2, J4.3, R11.2, R13.2, C16.2, U4.GND, C17.2, C19.2, U5.GND, U5.SDO, C20.2, C21.2, J6.2, C22.2, C23.2, C24.2, R26.2, U6.V-, C26.2, C25.2, J7.2, J8.2, C27.2, J9.2, C28.2, R31.2, C29.2, R33.2, Q2.S, D4.K, D5.K, Q3.S, R39.2, J12.3, J12.5, J12.9, TP4.TP]
net B2_FUSED class=power voltage=7.4 current=3 pins=[F1.2, Q1.D]
net +7V4 class=power voltage=7.4 current=3 pins=[Q1.S, D1.K, C1.+, C2.1, U1.VIN, C3.1, C4.1, R4.1, R12.1, TP1.TP]
net B2_GATE class=signal voltage=7.4 current=0 pins=[Q1.G, R1.1]
net B3_SW class=power voltage=7.4 current=3.5 pins=[U1.SW, L1.1, C7.2]
net B3_BST class=signal voltage=7.4 current=0 pins=[U1.BST, C7.1]
net +5V class=power voltage=5 current=3.5
  pins=[L1.2, C5.1, C6.1, R2.1, U2.VIN, C10.1, J2.1, J2.2, J6.1, J7.1, F2.1, J11.1, D3.K, BZ1.+, R37.1, TP2.TP]
net B3_FB class=signal voltage=0 current=0 pins=[U1.FB, R2.2, R3.1]
net B3_EN class=signal voltage=7.4 current=0 pins=[U1.EN, R4.2]
net B3_SS class=signal voltage=0 current=0 pins=[U1.SS, C8.1]
net B3_COMP class=signal voltage=0 current=0 pins=[U1.COMP, R5.1]
net B3_COMPRC class=signal voltage=0 current=0 pins=[R5.2, C9.1]
net +3V3 class=power voltage=3.3 current=0.3
  pins=[U2.VOUT, C11.1, U3.VDD, C12.1, C13.1, R6.1, U4.VS, C17.1, U5.VDD, U5.VDDIO, U5.CS, C20.1, C21.1, R17.1, R18.1, R19.1, R21.1, R23.1, U6.V+, C26.1, R27.1, R29.1, J12.1, TP3.TP]
net B5_VCORE class=signal voltage=0 current=0 pins=[U3.VCORE, C14.1]
net RESET_N class=signal voltage=0 current=0 pins=[U3.NRST, R6.2, C15.1, J12.10]
net B5_BSL class=signal voltage=0 current=0 pins=[U3.PA18, R7.1]
net UART_TX class=signal voltage=0 current=0 pins=[J2.5, U3.PA10]
net UART_RX class=signal voltage=0 current=0 pins=[J2.6, U3.PA11]
net PWM_A class=signal voltage=0 current=0 pins=[R8.1, R9.1, U3.PA15]
net ESC_PWM class=signal voltage=0 current=0 pins=[R8.2, J3.1, TP5.TP]
net +6V_BEC class=power voltage=6 current=1.5 pins=[J3.2, J4.2]
net PWM_B class=signal voltage=0 current=0 pins=[R10.1, R11.1, U3.PA16]
net SERVO_PWM class=signal voltage=0 current=0 pins=[R10.2, J4.1, TP6.TP]
net AIN0 class=signal voltage=0 current=0 pins=[R12.2, R13.1, C16.1, U3.PA27]
net SHUNT_P class=power voltage=0 current=0.001 pins=[R14.1, J5.1]
net SHUNT_N class=power voltage=0 current=0.001 pins=[R15.1, J5.2]
net B10_SP class=signal voltage=0 current=0 pins=[R14.2, C18.1, U4.IN+]
net B10_SN class=signal voltage=0 current=0 pins=[R15.2, C18.2, U4.IN-]
net B10_AMP class=signal voltage=0 current=0 pins=[U4.OUT, R16.1]
net AIN1 class=signal voltage=0 current=0 pins=[R16.2, C19.1, U3.PA26]
net I2C_SCL class=signal voltage=0 current=0 pins=[U5.SCL, R17.2, U3.PA1]
net I2C_SDA class=signal voltage=0 current=0 pins=[U5.SDA, R18.2, U3.PA0]
net IMU_INT class=signal voltage=0 current=0 pins=[U5.INT1, U3.PA17]
net ENC_RAW_A class=signal voltage=0 current=0 pins=[J6.3, R19.2, R20.1]
net DIN0 class=signal voltage=0 current=0 pins=[R20.2, C22.1, U3.PB6]
net ENC_RAW_B class=signal voltage=0 current=0 pins=[J6.4, R21.2, R22.1]
net DIN1 class=signal voltage=0 current=0 pins=[R22.2, C23.1, U3.PB7]
net ENC_RAW_Z class=signal voltage=0 current=0 pins=[J6.5, R23.2, R24.1]
net DIN4 class=signal voltage=0 current=0 pins=[R24.2, C24.1, U3.PB14]
net DIST_IN class=signal voltage=0 current=0 pins=[R26.1, R25.1, J7.3]
net B14_INP class=signal voltage=0 current=0 pins=[R25.2, C25.1, U6.IN+]
net AIN2 class=signal voltage=0 current=0 pins=[U6.OUT, U6.IN-, U3.PA25]
net BUMPER_IN class=signal voltage=0 current=0 pins=[J8.1, R27.2, R28.1]
net DIN2 class=signal voltage=0 current=0 pins=[R28.2, C27.1, U3.PB8]
net ESTOP_IN class=signal voltage=0 current=0 pins=[J9.1, R29.2, R30.1]
net DIN3 class=signal voltage=0 current=0 pins=[R30.2, C28.1, U3.PB9]
net ESTOP_PWR_FEED class=power voltage=5 current=0.0010638297872340426 pins=[F2.2, J10.1]
net ESTOP_PWR_IN class=signal voltage=0 current=0 pins=[J10.2, R31.1, R32.1]
net B18_CHG class=signal voltage=0 current=0 pins=[R32.2, D2.A]
net B18_TIMER class=signal voltage=0 current=0 pins=[D2.K, C29.1, R33.1, R34.1]
net B18_GATE class=signal voltage=0 current=0 pins=[R34.2, Q2.G]
net ESC_RELAY class=power voltage=5 current=0.08 pins=[J11.2, D3.A, Q2.D]
net LED_STATUS class=signal voltage=3.3 current=0 pins=[R35.1, U3.PA7]
net B19_A class=signal voltage=0 current=0 pins=[R35.2, D4.A]
net LED_FAULT class=signal voltage=3.3 current=0 pins=[R36.1, U3.PA9]
net B20_A class=signal voltage=0 current=0 pins=[R36.2, D5.A]
net B21_DRAIN class=signal voltage=0 current=0 pins=[BZ1.-, R37.2, Q3.D]
net B21_GATE class=signal voltage=0 current=0 pins=[R38.2, Q3.G, R39.1]
net DOUT0 class=signal voltage=0 current=0 pins=[R38.1, U3.PB3]
net SWDIO class=signal voltage=0 current=0 pins=[J12.2, U3.SWDIO]
net SWCLK class=signal voltage=0 current=0 pins=[J12.4, U3.SWCLK]

# Sur quoi — la carte nue : couches, finition, vernis, trous, règles
board size=[100, 72] r=3 t=1.6 layers=4 copper=35 finish=ENIG mask=vert silk=blanc
  coating type=none thickness=50 sides=both
  hole at=[4, 4] d=3.2 land=6
  hole at=[96, 4] d=3.2 land=6
  hole at=[4, 68] d=3.2 land=6
  hole at=[96, 68] d=3.2 land=6
rules fab=jlc
  classes = {}
`;
