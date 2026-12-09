import { render } from 'preact';
import '@fontsource-variable/literata';
import '@fontsource-variable/literata/wght-italic.css';
import '@fontsource-variable/source-sans-3';
import './arayuz/stil.css';
import { Istemci, tekSekmeKilidi } from './veri/istemci';
import { Uygulama, BaskaSekme } from './arayuz/Uygulama';
import { dokunmaKipiUygula, temaUygula } from './arayuz/tema';
import { cikisHayaletleriniKur } from './arayuz/kapanis';
import { kalemDurumunuBaslat } from './arayuz/kalem-durumu';

temaUygula();
dokunmaKipiUygula();
cikisHayaletleriniKur();
kalemDurumunuBaslat();

const kok = document.getElementById('uygulama')!;

(async () => {
  if (!(await tekSekmeKilidi())) {
    render(<BaskaSekme />, kok);
    return;
  }
  render(<Uygulama istemci={new Istemci()} />, kok);
})();
