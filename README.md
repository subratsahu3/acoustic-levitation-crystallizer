# Acoustic Levitation Drug Crystallization Lab

Interactive benchtop simulator for **containerless ultrasonic acoustic levitation** pharmaceutical crystallization, comparing microgravity-like standing-wave droplet nucleation against conventional glass-vial wall-seeded crystallization.

## Features
- **Gor'kov Potential & Trap Physics**: Computes acoustic wavelength ($\lambda/2$), radiation-to-gravity restoring ratio, Bond number flattening, and trap stability.
- **Polymorph Selection & CNT Kinetics**: Compares homogeneous containerless nucleation vs. heterogeneous container-wall contact angle nucleation across Acetaminophen, Carbamazepine, Indomethacin, and Ritonavir.
- **USP Dissolution & Bioavailability**: Projects cumulative release profiles and AUC gains.

## Local Verification
```bash
npm install
npm test
npm run build
```
