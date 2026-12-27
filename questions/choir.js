/* Blind Box Choir: the five portfolio pages, rebuilt with live words.
   Places are in the page's own units, 2000 x 1545. */
const arduino = [`#define THRES 150
#define SAMPLES 30

#define SERIAL_DEBUG

#define LED1 2
#define LED2 3
#define LED3 4
#define LED4 5
#define LED5 6

typedef struct touchPad {  // one touch pad
  int pin;
  int unpValue;
  int value;
  char state = 0, prevState = 0;
  char toggleState = 0;
};

touchPad touchPad1, touchPad2, touchPad3, touchPad4, touchPad5;

void setup() {
  //
  Serial.begin(115200);
  //  Serial.begin(9600);
  /* Set A0 pull-up resistor, used to charge internal capacitor */
  pinMode(A0, INPUT_PULLUP);
  analogRead(A0);

  pinMode(LED1, OUTPUT);
  digitalWrite(LED1, 0);
  pinMode(LED2, OUTPUT);
  digitalWrite(LED2, 0);
  pinMode(LED3, OUTPUT);
  digitalWrite(LED3, 0);
  pinMode(LED4, OUTPUT);
  digitalWrite(LED4, 0);
  pinMode(LED5, OUTPUT);
  digitalWrite(LED5, 0);

  /* Initialize sensors */
  touchPadInit(&touchPad1, A1);
  touchPadInit(&touchPad2, A2);
  touchPadInit(&touchPad3, A3);
  touchPadInit(&touchPad4, A4);
  touchPadInit(&touchPad5, A5);

#ifdef SERIAL_DEBUG
  Serial.begin(115200);
  //  Serial.begin(9600);
#endif
}

int flag1,flag2,flag3,flag4,flag5=0;
void loop() {

  //  Serial.println("Hello!");
  //wait 500 milliseconds`, `  /* Scan sensors */
  touchPadScan(&touchPad1);
  touchPadScan(&touchPad2);
  touchPadScan(&touchPad3);
  touchPadScan(&touchPad4);
  touchPadScan(&touchPad5);

  /* Use sensors reading to control LEDs */
  digitalWrite(LED1, touchPad1.toggleState);
  digitalWrite(LED2, touchPad2.toggleState);
  digitalWrite(LED3, touchPad3.toggleState);
  digitalWrite(LED4, touchPad4.toggleState);
  digitalWrite(LED5, touchPad5.toggleState);

${[1, 2, 3, 4, 5].map((n) => `  if(flag${n}==0 && int(touchPad${n}.toggleState)==1){
    //Serial.println("You Pressed ${n}");
    flag${n}=1;
  }else  if(flag${n} == 1&& int(touchPad${n}.toggleState)==0){
    //Serial.println("You Released ${n}");
    flag${n}=0;
    Serial.print(${n});
  }`).join('\n\n')}

}`, `void touchPadInit(touchPad *pad, int pin) { // set up the pad's pin
  pad->pin = pin;
  pad->unpValue = (sampleB(pin) - sampleA(pin));
  DIDR0 |= 1;
  DIDR0 |= 1 << (pin - A0);
}

int sampleA(int sensePin) {
  /* Sample capacitor is charged to VCC
     via A0 pull-up resistor, touch pad
     is discharged by pulling pin low
  */
  ADMUX = 0b01000000;
  pinMode(sensePin, OUTPUT);
  digitalWrite(sensePin, 0);

  pinMode(sensePin, INPUT);
  ADMUX = 0b01000000 | sensePin - A0;

  ADCSRA |= 1 << ADSC;
  while ((ADCSRA & (1 << ADSC)) != 0);

  return ADC;
}

int sampleB(int sensePin) {
  /* Sample capacitor is discharged by selecting
     GND as ADC input, touch pad is charged to VCC
     via pin pull-up resistor
  */
  ADMUX = 0b01001111;
  pinMode(sensePin, INPUT_PULLUP);

  pinMode(sensePin, INPUT);
  ADMUX = 0b01000000 | sensePin - A0;

  ADCSRA |= 1 << ADSC;
  while ((ADCSRA & (1 << ADSC)) != 0);

  return ADC;
}

void touchPadScan(touchPad *pad) {
  static float A, B;

  A = 0;
  B = 0;

  /* Get some readings from sensor and calculate average */
  for (int i = 0; i < SAMPLES; i++) {
    A += sampleA(pad->pin);
    B += sampleB(pad->pin);
  }

  A /= SAMPLES;
  B /= SAMPLES;

  pad->value = (B - A);

  /* Member unpValue is a running average of the unpressed readings.
     A sudden change in sensor reading is interpreted as a touch
  */
  if (pad->value > (pad->unpValue + THRES))
    pad->state = 1;
  else {
    pad->state = 0;
    pad->unpValue = ((float)pad->unpValue * 0.9) + ((float)pad->value * 0.1);
  }

  if (pad->state == 1 && pad->prevState == 0)
    pad->toggleState = !pad->toggleState;

  pad->prevState = pad->state;
}`];
const player = (n) => `  case ${n}:
${n === 3 || n === 8 ? '    // println(88888);\n' : ''}    if ( player${n}.isPlaying() )
    {
      player${n}.pause();
    } else
    {
      // simply call loop again to resume playing from where it was paused
      player${n}.loop();
    }
    break;`;
const files = [1, 2, 11, 4, 5, 11, 7, 8, 9, 13];
const processing = [`import processing.serial.*;

import ddf.minim.*;
import processing.sound.*;
int backgroundColor[] = {255, 255, 255};

Minim minim;
${files.map((_, i) => `AudioPlayer player${i + 1};`).join('\n')}

Serial port1;
Serial port2;

int val1;
int val2;

void setup() {

  size(512, 200, P3D);
  minim = new Minim(this);
${files.map((f, i) => `  player${i + 1} = minim.loadFile("${f}.aiff");`).join('\n')}

  port1 = new Serial(this, "/dev/cu.usbmodem14101", 115200);
  port2 = new Serial(this, "/dev/cu.usbserial-1420", 115200);
}

void draw() {

  stroke(255);
  background(backgroundColor[0], backgroundColor[1], backgroundColor[2]);

  for(int i = 0; i < player1.bufferSize() - 1; i++)
  {
    float x1 = map( i, 0, player1.bufferSize(), 0, width );
    float x2 = map( i+1, 0, player1.bufferSize(), 0, width );
    line( x1, 50 + player1.left.get(i)*50, x2, 50 + player1.left.get(i+1)*50 );
    line( x1, 150 + player1.right.get(i)*50, x2, 150 + player1.right.get(i+1)*50 );
  }

  // draw a line to show where in the song playback is currently located
  float posx = map(player1.position(), 0, player1.length(), 0, width);
  stroke(0,200,0);
  line(posx, 0, posx, height);`, `${[1, 2].map((n) => `  if (port${n}.available()>0) {
    // If data is available,
    val${n} = port${n}.read();
    if(val${n} >= 48 && val${n}<=57){
      val${n}=val${n}-48;
      switchData(val${n});
      println(val${n});
    }
  }`).join('\n\n')}

}
void switchData(int val) {

  switch(val) {

${[1, 2, 3, 4].map(player).join('\n\n')}`, `${[5, 6, 7, 8, 9, 10].map(player).join('\n\n')}

  }
  for (int i = 0; i < 3; i++) {
    backgroundColor[i] = int(random(255));
  }
}`];

// The mind map: x, y, w and h of each printed box.
const nodes = [
  [127, 304, 206, 50, 'Blind box consumption trap'], [358, 304, 155, 50, 'After the freshness'], [536, 304, 156, 50, 'Psychological emptiness'],
  [245, 396, 346, 82, 'How to fulfill psychological emptiness after short‑term pleasure?', 1], [127, 396, 89, 50, 'Buy again'],
  [127, 549, 189, 50, 'Self spiritual satisfaction'], [340, 549, 118, 50, 'How to get it?'], [494, 549, 220, 50, 'Creative effort'],
  [127, 630, 136, 52, 'Creativity'], [306, 630, 278, 52, 'Original and adaptive'],
  [127, 709, 662, 50, 'Make blind box dolls playable and meaningful to me'], [127, 785, 575, 50, 'By modifying them into interactive art installations'],
];

export const pages = [
  [
    { plate: 'cover', w: 2000, h: 1545, alt: 'A pink town of small houses with dolls and music notes floating over it', items: [
      { tag: 'h3', x: 98, y: 116, w: 900, s: 54, text: ['Interactive installation<br>Music visualization 3D animation'], light: 1, pics: [['town-wide', 2400, 1332]] },
      { tag: 'h2', x: 96, y: 368, w: 1000, s: 92, text: ['Blind Box Choir'] },
      { tag: 'p', x: 98, y: 556, w: 960, s: 32, text: ['This project has two final outcomes: a DIY musical instrument and its music visualization animation. Through coding and circuiting with Arduino and Processing, and editing melody in FL Studio, I turned my blind box collection into a playable, interactive music installation.'] },
      { tag: 'a', x: 98, y: 806, w: 420, s: 32, text: ['Watch the animation'], href: 'https://youtu.be/R3vuaZ0cYto' },
      { tag: 'a', x: 98, y: 862, w: 420, s: 32, text: ['Watch the choir'], href: 'https://youtu.be/hSq87Emm6J0' },
    ] },
  ],
  [
    { plate: 'story', w: 820, h: 1545, alt: 'A large pink doll machine, ten small dolls labelled cost total $118, and five drawings: Pop Mart, first, more, a full box, too much', items: [
      { tag: 'h2', x: 45, y: 66, w: 760, s: 84, text: ['Inspiration Story'] },
      { tag: 'p', x: 56, y: 640, w: 690, s: 28, text: ['When I entered the Pop Mart blind box store for the first time, I was immediately attracted by it. I started from buying one, to three, even a whole set at a time. So far I have more than 80 of these little dolls. Apart from looking cute, they don’t have any substantial meaning to me, and they took up too much space on my table. I had to put them in a cardboard box. I started thinking: why and how did I go from being interested to not interested? Do they really mean anything to me?'], pics: [['machine', 592, 544]] },
      { tag: 'p', x: 56, y: 1246, w: 690, s: 28, text: ['Furthermore, how can I help myself and other young people better understand the difference between psychological addiction and real interest?'], pics: [['moods', 1006, 215]] },
    ] },
    { plate: 'research', w: 1180, h: 1545, alt: 'Photos of a hand opening a blind box, lucky bags on sale, a blind box shop and a full display case', items: [
      { tag: 'h2', x: 85, y: 66, w: 600, s: 84, text: ['Research'] },
      { tag: 'h3', x: 718, y: 136, w: 400, s: 40, text: ['Definition'], pics: [['unbox', 269, 160]] },
      { tag: 'p', x: 718, y: 194, w: 400, s: 21, text: ['Blind box is a commodity strategy. Consumers don’t know in advance exactly what is in the box, or what it looks like, until they unpack it after purchase.'] },
      { tag: 'h3', x: 84, y: 314, w: 560, s: 40, text: ['Origin & Development'], pics: [['stores', 579, 237]] },
      { tag: 'p', x: 88, y: 372, w: 415, s: 20, text: ['The blind box originated from the “lucky bag” at the end of the Meiji period in Japan. Stores created it to clear leftover stock and reduce the waste caused by hoarding. As lucky bags became a regular product, they gradually evolved into today’s blind box. To attract young people, the products inside are mostly toys and intellectual property dolls.'] },
      { tag: 'h3', x: 518, y: 598, w: 560, s: 40, text: ['Consumer Psychology'], pics: [['shelf', 201, 302]] },
      { tag: 'p', x: 520, y: 654, w: 420, s: 21, text: ['A sense of mastery, competence, or success can be gained through collections.'] },
      { tag: 'h3', x: 69, y: 816, w: 700, s: 40, text: ['Negative Phenomenon'] },
      { tag: 'p', x: 69, y: 872, w: 1060, s: 21, list: 1, text: ['Wasted resources, caused by repetitive manufacturing and purchases.', 'Adolescent psychological addiction, due to the gambling nature of blind boxes and their false value promotion:'] },
      { tag: 'p', x: 69, y: 954, w: 440, s: 21, text: ['<b>a. Overinvolvement</b><br>Spending too much time, energy and money on buying blind boxes makes it difficult to control the impulse to buy them.'] },
      { tag: 'p', x: 223, y: 1138, w: 400, s: 21, text: ['<b>b. Increased tolerance</b><br>It takes more and more money, and more blind boxes, to achieve the desired excitement.'] },
      { tag: 'p', x: 593, y: 954, w: 440, s: 21, text: ['<b>c. Withdrawal reaction</b><br>Difficulty in reducing or stopping the purchase of blind boxes, and feeling uncomfortable or depressed when not buying them.'] },
      { tag: 'p', x: 747, y: 1138, w: 400, s: 21, text: ['<b>d. Serious impact</b><br>Buying blind boxes affects normal study, work and interpersonal communication, causing economic pressure or inducing emotional depression.'] },
      { tag: 'h3', x: 69, y: 1296, w: 700, s: 40, text: ['Adverse Consequences'] },
      { tag: 'p', x: 69, y: 1354, w: 1030, s: 21, text: ['It <b>decreases creativity</b> and problem solving. Teenagers addicted to blind boxes depend too much on the short joy of impulsive purchases, rather than exercising creative thinking to get their own spiritual satisfaction.'] },
    ] },
  ],
  [
    { plate: 'map', w: 820, h: 870, alt: 'Mind map on torn pink paper', items: [
      { tag: 'h2', x: 72, y: 66, w: 700, s: 84, text: ['Mindmap'] },
      { tag: 'map', nodes },
    ] },
    { plate: 'concept', w: 1180, h: 870, alt: '', items: [
      { tag: 'h2', x: 188, y: 66, w: 700, s: 84, text: ['Concept'] },
      { tag: 'p', x: 188, y: 218, w: 890, s: 33, text: ['Transforming existing items, rather than acquiring new ones, is my creative philosophy at the moment. Even though I have realized the meaninglessness of the blind box itself, that doesn’t stop me from taking such a meaningless and controversial product of consumerism as a creative media object. Through the practice of being a maker, in coding, circuiting, music and visualization, I bring attention to creativity itself rather than its surface meaning.'] },
    ] },
    { plate: 'plan', w: 2000, h: 719, full: 1, alt: 'Drawn plan: ten dolls plus ten different tracks made in FL Studio and GarageBand, a two minute demo, an Arduino Uno, touch the dolls, record your music', items: [
      { tag: 'pic', pics: [['plan', 1886, 879]] },
    ] },
  ],
  [
    { plate: 'process', w: 785, h: 1545, alt: 'Arduino board, wires and copper tape, me wiring the first dolls, three tests, the circuit drawing and the town being edited in Unity', items: [
      { tag: 'h2', x: 38, y: 38, w: 600, s: 84, text: ['Process'], pics: [['process', 1001, 896]] },
      { tag: 'h3', x: 106, y: 950, w: 330, s: 48, text: ['Circuit'], pics: [['circuit', 561, 654]] },
      { tag: 'h3', x: 444, y: 1042, w: 336, s: 48, lh: 1.7, text: ['Music<br>Visualization'], pics: [['unity', 463, 226]] },
      { tag: 'p', x: 450, y: 1392, w: 320, s: 32, text: ['Unity 3D editing'] },
    ] },
    { plate: 'code', w: 1215, h: 1545, alt: '', items: [
      { tag: 'h2', x: 44, y: 38, w: 900, s: 84, text: ['Arduino Code'] },
      { tag: 'code', x: 4, y: 134, w: 1139, h: 606, label: 'Arduino code', text: arduino },
      { tag: 'h2', x: 46, y: 742, w: 900, s: 84, text: ['Processing Code'] },
      { tag: 'code', x: 4, y: 840, w: 1139, h: 636, label: 'Processing code', text: processing },
    ] },
  ],
  [
    { plate: 'outcome', w: 2000, h: 1545, alt: 'Two scenes from the pink Unity town, the ten dolls wired with copper tape to two Arduino boards and a laptop, and the ten dolls standing in a row', items: [
      { tag: 'h2', x: 40, y: 66, w: 700, s: 88, text: ['Outcome'] },
      { tag: 'h3', x: 45, y: 222, w: 600, s: 30, light: 1, text: ['Unity 3D animation'], pics: [['train', 1045, 559], ['town', 1045, 641]] },
      { tag: 'a', x: 45, y: 262, w: 420, s: 30, text: ['Watch the animation'], href: 'https://youtu.be/R3vuaZ0cYto' },
      { tag: 'h3', x: 928, y: 92, w: 460, s: 30, light: 1, text: ['Interactive music synthesizer'], pics: [['instrument', 1682, 1348]] },
      { tag: 'a', x: 928, y: 132, w: 420, s: 30, text: ['Watch the choir'], href: 'https://youtu.be/hSq87Emm6J0' },
      { tag: 'p', x: 878, y: 1042, w: 460, s: 30, text: ['Through transforming blind boxes into a playable “choir”, I reassign their meaning to me.'], pics: [['choir', 2400, 399]] },
    ] },
  ],
];
