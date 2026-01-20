import { RailgunEngine } from "@railgun-community/engine";
import { Level } from "level";

async function setupWallet() {
  const db = new Level("./engine-DB");
  const artifactGetter: ArtifactGetter = {
    getArtifacts: async () => ({
      /* empty artifacts */
    }),
  };

  const quickSync: QuickSync = {
    sync: async () => {
      /* empty sync */
    },
  };

  const validator = {
    validate: async () => {
      /* empty validation */
    },
  };
  const engine = await RailgunEngine.initForWallet("mywallet",db, artifactGetter, quickSync, validator);
  // console.log(engine);
  console.log("Wallet setup complete", engine);

  const chain = ""
  const railgunSmartWalletContractAddress = "0xecfcf3b4ec647c4ca6d49108b311b7a7c9543fea"
  const relayAdaptV2ContractAddress = "0x7e3d929EbD5bDC84d02Bd3205c777578f33A214D"
  
  
  engine.loadNetwork()
}

setupWallet();