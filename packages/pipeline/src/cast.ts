import type { CharacterDefinition } from "@reel/shared";

/**
 * Default recurring cast. Characters are data: the same rig draws them all,
 * so adding a character is a palette + hair/outfit choice, and they stay
 * on-model in every scene.
 */
export const DEFAULT_CAST: CharacterDefinition[] = [
  {
    id: "naraa",
    name: "Нараа",
    palette: { skin: "#e8b48f", hair: "#1c1020", outfit: "#5b2a9e", outfitTrim: "#d99a2b" },
    hairStyle: "braid",
    outfit: "deel",
  },
  {
    id: "bat",
    name: "Бат",
    palette: { skin: "#d9a07a", hair: "#140b14", outfit: "#1f3f7a", outfitTrim: "#c8892a" },
    hairStyle: "short",
    outfit: "deel",
  },
];
