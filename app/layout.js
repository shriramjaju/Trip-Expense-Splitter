import {
  Caveat,
  Dancing_Script,
  Fraunces,
  Lora,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Source_Serif_4,
} from 'next/font/google';
import './globals.css';

const sans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400', '500', '600', '700', '800'],
});

// Fonts used only for the tip at the bottom of each page.
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', style: ['italic'] });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair', style: ['italic'] });
const caveat = Caveat({ subsets: ['latin'], variable: '--font-caveat' });
const lora = Lora({ subsets: ['latin'], variable: '--font-lora', style: ['italic'] });
const sourceSerif = Source_Serif_4({ subsets: ['latin'], variable: '--font-source-serif', style: ['italic'] });
const dancing = Dancing_Script({ subsets: ['latin'], variable: '--font-dancing' });

export const metadata = {
  title: 'Trip expense splitter',
  description: 'Split trip expenses between friends and see the fewest payments that settle everyone up.',
};

export default function RootLayout({ children }) {
  const fontVariables = [sans, fraunces, playfair, caveat, lora, sourceSerif, dancing]
    .map((font) => font.variable)
    .join(' ');

  return (
    <html lang="en" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}