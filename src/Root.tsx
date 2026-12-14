import React from "react";
import { Composition } from "remotion";
import { Prueba } from "./videos/prueba/Prueba";
import { AlexShort } from "./videos/alejandro/Alex";
import { TOTAL as ALEX_TOTAL } from "./videos/alejandro/story";
import { DavidShort } from "./videos/david/David";
import { TOTAL as DAVID_TOTAL } from "./videos/david/story";
import { EiffelShort } from "./videos/eiffel/Eiffel";
import { TOTAL as EIFFEL_TOTAL } from "./videos/eiffel/story";
import { TitanicShort } from "./videos/titanic/Titanic";
import { TOTAL as TITANIC_TOTAL } from "./videos/titanic/story";
import { GedeonShort } from "./videos/gedeon/Gedeon";
import { CarneShort } from "./videos/carne/Carne";
import { TOTAL as CARNE_TOTAL } from "./videos/carne/story";
import { JineteShort } from "./videos/jinete/Jinete";
import { TOTAL as JINETE_TOTAL } from "./videos/jinete/story";
import { PolloShort } from "./videos/pollo/Pollo";
import { TOTAL as POLLO_TOTAL } from "./videos/pollo/story";
import { EmusShort } from "./videos/emus/Emus";
import { TOTAL as EMUS_TOTAL } from "./videos/emus/story";
import { MelazaShort } from "./videos/melaza/Melaza";
import { TOTAL as MELAZA_TOTAL } from "./videos/melaza/story";
import { TOTAL as GEDEON_TOTAL } from "./videos/gedeon/story";
// Registra cada short nuevo aquí, con su propio id.
export const Root: React.FC = () => (
  <>
    <Composition id="Prueba" component={Prueba} durationInFrames={60} fps={30} width={1080} height={1920} />
    <Composition id="Alejandro" component={AlexShort} durationInFrames={ALEX_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Eiffel" component={EiffelShort} durationInFrames={EIFFEL_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Titanic" component={TitanicShort} durationInFrames={TITANIC_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Gedeon" component={GedeonShort} durationInFrames={GEDEON_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Carne" component={CarneShort} durationInFrames={CARNE_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Jinete" component={JineteShort} durationInFrames={JINETE_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Pollo" component={PolloShort} durationInFrames={POLLO_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Emus" component={EmusShort} durationInFrames={EMUS_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Melaza" component={MelazaShort} durationInFrames={MELAZA_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="David" component={DavidShort} durationInFrames={DAVID_TOTAL} fps={30} width={1080} height={1920} />
  </>
);
