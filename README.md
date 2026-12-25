# Academic Records

A report card nobody can quietly change. Fill one in, press a wax seal onto it, then change a single mark and watch the seal crack.

![A paper report card with a wax seal](public/og.jpg)

A smart contract keeps the proof. It never sees the student's name or marks.

## Why it works this way

The first version of this project stored each student's name and grade directly on the blockchain, and anyone at all could write to it. Both were mistakes. A public chain can be read by everyone and never forgets, and a record anyone can write proves nothing.

So now:

- **Only a fingerprint goes on the chain.** It's a 32-byte number made from every letter and mark on the card. Change anything and the number is completely different.
- **Every card carries a secret random number.** Without it, someone could work out a mark by trying all the possible ones.
- **Only approved schools can seal**, and only the registrar can approve a school.
- **A card can be cancelled** by the school that sealed it or by the registrar, but never deleted or sealed again.

## The pages

| Page | What you do there |
| --- | --- |
| Make a card | Fill it in, seal it, try to cheat, download it or copy a link |
| Check one | Open a card you were given: real, cancelled, or not the sealed one |
| The chain | See everything the contract has recorded, approve schools, cancel cards |

## Two chains

**Practice chain.** This is the default. The compiled contract runs in a real Ethereum virtual machine inside your browser tab. It's free and there's nothing to install, but only your browser can see it.

**Test networks.** With a wallet such as MetaMask on Sepolia or Avalanche Fuji, you can put your own copy of the contract online, and then other people can check your cards. The app refuses every other network, so it can't spend real money.

## The contract

[`contracts/AcademicRecords.sol`](contracts/AcademicRecords.sol)

| Function | Who can call it |
| --- | --- |
| `seal(card)` | An approved school |
| `cancel(card)` | The school that sealed it, or the registrar |
| `setSchool(school, allowed)` | The registrar, who is whoever created the contract |
| `check(card)` | Anyone, for free |

It's about 60 lines with no libraries. It hasn't been audited, so treat it as a learning project.

## Run it

```bash
npm install
npm run dev        # http://localhost:8080
npm test           # 15 checks, most of them against the real contract
npm run compile    # after changing the Solidity
npm run build
```

One of the tests compiles the Solidity again and fails if the app is using an old copy.

## Limits

- The seal proves a card is what the school sealed. It can't prove the school was right.
- Someone who has the card file has everything on it, so share it as carefully as the paper one.
- If a school's key is stolen, the thief can seal cards until the registrar removes that school.

Built with React, TypeScript, Solidity, viem and EthereumJS.

---

Made by [Akash Lakhwan](https://akash-portfolio-ashy.vercel.app/)
