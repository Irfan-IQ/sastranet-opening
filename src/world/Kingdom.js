import * as THREE from 'three';
import { ImperialCapital } from './ImperialCapital.js';
import { NorthernFortress } from './NorthernFortress.js';
import { EasternCitadel } from './EasternCitadel.js';
import { SouthernRuins } from './SouthernRuins.js';
import { WesternValley } from './WesternValley.js';

// World anchors — used by camera waypoints
export const REGIONS = {
  capital:   { pos: new THREE.Vector3(   0,   2,    0) },
  northern:  { pos: new THREE.Vector3(   0,  18, -180) },
  eastern:   { pos: new THREE.Vector3( 120,  10,  -80) },
  southern:  { pos: new THREE.Vector3(   0,   0,  100) },
  western:   { pos: new THREE.Vector3(-140,   0,   20) },
};

// Assembles all regions into one group with the right world-positions.
export class Kingdom {
  constructor() {
    this.group = new THREE.Group();

    this.capital = new ImperialCapital();
    this.capital.group.position.copy(REGIONS.capital.pos);
    this.group.add(this.capital.group);

    this.northern = new NorthernFortress();
    this.northern.group.position.copy(REGIONS.northern.pos);
    this.group.add(this.northern.group);

    this.eastern = new EasternCitadel();
    this.eastern.group.position.copy(REGIONS.eastern.pos);
    this.group.add(this.eastern.group);

    this.southern = new SouthernRuins();
    this.southern.group.position.copy(REGIONS.southern.pos);
    this.group.add(this.southern.group);

    this.western = new WesternValley();
    this.western.group.position.copy(REGIONS.western.pos);
    this.group.add(this.western.group);
  }

  syncFromState() {
    this.capital.syncFromState();
    this.northern.syncFromState();
    this.eastern.syncFromState();
    this.southern.syncFromState();
    this.western.syncFromState();
  }
}
