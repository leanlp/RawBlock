export type SeoFaqItem = { question: string; answer: string };
export type SeoLink = { href: string; label: string };

export type SeoPageContent = {
  h1: string;
  paragraphs: string[];
  faqs: SeoFaqItem[];
  relatedLinks: SeoLink[];
};

export type SeoPageKey =
  | "home"
  | "decoder"
  | "scriptLab"
  | "mempool"
  | "blocks"
  | "fees"
  | "vitals"
  | "graph"
  | "academy"
  | "about";

const EN: Record<SeoPageKey, SeoPageContent> = {
  home: {
    h1: "Bitcoin Explorer, Protocol Labs, and Research",
    paragraphs: [
      "Raw Block combines live mainnet telemetry with hands-on Bitcoin tooling so you can inspect blocks, mempool pressure, fees, and network health without running a local node.",
      "Use the transaction decoder and Script Lab to move from raw hex to consensus-level understanding, then follow Academy paths and research registries for structured learning.",
    ],
    faqs: [
      {
        question: "Do I need my own Bitcoin node to use Raw Block?",
        answer:
          "The explorer gets data from public Bitcoin providers and labels the source of its readings.",
      },
      {
        question: "What can I search from the home dashboard?",
        answer:
          "Enter a transaction ID, address, or block height/hash to route into the decoder or block inspector automatically.",
      },
    ],
    relatedLinks: [
      { href: "/explorer/decoder", label: "Transaction Decoder" },
      { href: "/explorer/mempool", label: "Live Mempool" },
      { href: "/lab/script", label: "Script Lab" },
      { href: "/academy", label: "Bitcoin Academy" },
    ],
  },
  decoder: {
    h1: "Bitcoin Transaction Decoder",
    paragraphs: [
      "Paste a txid, address, or raw transaction hex to inspect inputs, outputs, witness stacks, script disassembly, and fee economics in a readable layout.",
      "Privacy heuristics highlight common clustering patterns; always verify conclusions against your own node or independent analytics.",
    ],
    faqs: [
      {
        question: "Which formats does the decoder accept?",
        answer: "64-character txids, Bitcoin addresses (legacy, nested SegWit, bech32), and signed raw hex transactions.",
      },
      {
        question: "How is witness data shown for SegWit transactions?",
        answer:
          "Witness stacks are listed per input with opcode-level script traces where available, alongside the legacy scriptSig fields.",
      },
    ],
    relatedLinks: [
      { href: "/lab/script", label: "Script Lab" },
      { href: "/explorer/mempool", label: "Mempool Explorer" },
      { href: "/explorer/blocks", label: "Block Ledger" },
      { href: "/glossary/segwit", label: "SegWit glossary" },
    ],
  },
  scriptLab: {
    h1: "Bitcoin Script Lab and Debugger",
    paragraphs: [
      "Step through Bitcoin Script with a visual stack machine, opcode highlighting, and consensus trace presets for common locking patterns.",
      "Load scenarios for P2PKH, multisig, Taproot key-path spends, and custom scripts to see exactly where validation succeeds or fails.",
    ],
    faqs: [
      {
        question: "Does the Script Lab execute real mainnet transactions?",
        answer:
          "No. It interprets script snippets locally for education. Use the transaction decoder to inspect confirmed on-chain scripts.",
      },
      {
        question: "Can I paste my own script hex?",
        answer: "Yes. Enter hex or assembly-style script fragments and advance opcode-by-opcode through the stack trace.",
      },
    ],
    relatedLinks: [
      { href: "/explorer/decoder", label: "Transaction Decoder" },
      { href: "/lab/taproot", label: "Taproot Playground" },
      { href: "/lab/consensus", label: "Consensus Debugger" },
      { href: "/glossary/consensus-rules", label: "Consensus rules glossary" },
    ],
  },
  mempool: {
    h1: "Live Bitcoin Mempool Explorer",
    paragraphs: [
      "Watch unconfirmed transactions stream in with fee-rate bands, virtual size pressure, and timing cues that reflect how miners prioritize the next block.",
      "Pair mempool context with the block ledger and fee dashboards when estimating confirmation times or diagnosing congestion spikes.",
    ],
    faqs: [
      {
        question: "Why does mempool size differ between nodes?",
        answer:
          "Each full node maintains its own mempool subject to relay policy, feerate filters, and eviction rules. Raw Block shows the mempool.space feed with source labels.",
      },
      {
        question: "How often is mempool data refreshed?",
        answer: "Live projections use the provider’s WebSocket feed. Recent transaction snapshots refresh periodically.",
      },
    ],
    relatedLinks: [
      { href: "/explorer/fees", label: "Fee Estimates" },
      { href: "/explorer/blocks", label: "Recent Blocks" },
      { href: "/explorer/decoder", label: "Transaction Decoder" },
      { href: "/glossary/mempool", label: "Mempool glossary" },
    ],
  },
  blocks: {
    h1: "Bitcoin Block Explorer Ledger",
    paragraphs: [
      "Browse recent blocks with miner attribution, inter-block timing, and one-click drill-down into headers, coinbase traces, and transaction lists.",
      "Compare blocks side-by-side or open a specific height/hash to audit merkle structure and subsidy mechanics.",
    ],
    faqs: [
      {
        question: "How are miner labels assigned?",
        answer:
          "Pool tags are inferred from coinbase metadata and known templates in recent blocks, with Unknown shown when attribution is ambiguous.",
      },
      {
        question: "Can I open a block by height?",
        answer: "Yes. Use the block route with a numeric height or the 64-character block hash from the ledger.",
      },
    ],
    relatedLinks: [
      { href: "/explorer/decoder", label: "Transaction Decoder" },
      { href: "/explorer/miners", label: "Miner Forensics" },
      { href: "/explorer/mempool", label: "Mempool Feed" },
      { href: "/glossary/coinbase-transaction", label: "Coinbase glossary" },
    ],
  },
  academy: {
    h1: "Bitcoin Academy Learning Paths",
    paragraphs: [
      "Structured concept nodes connect blocks, transactions, mempool policy, mining incentives, and security models into guided journeys you can resume anytime.",
      "Each node links to live explorer modules and labs so theory maps directly to observable mainnet behavior.",
    ],
    faqs: [
      {
        question: "Is Academy content available in Spanish?",
        answer: "Yes. Toggle to /es/academy for mirrored research and academy nodes where translations exist.",
      },
      {
        question: "How are Academy nodes verified?",
        answer: "Nodes include verification timestamps and cross-links to primary protocol references where applicable.",
      },
    ],
    relatedLinks: [
      { href: "/paths/bitcoin-foundations", label: "Bitcoin Foundations path" },
      { href: "/research", label: "Research hub" },
      { href: "/lab/script", label: "Script Lab" },
      { href: "/glossary", label: "Protocol glossary" },
    ],
  },
  about: {
    h1: "About Raw Block — Data Sourcing and Trust",
    paragraphs: [
      "Raw Block is operated by an independent team publishing open-source frontend code and documenting every data path that feeds explorer and lab modules.",
      "Explorer metrics come from mempool.space and Blockstream. Raw Block labels providers, cached observations, and historical snapshots.",
    ],
    faqs: [
      {
        question: "Where does block and mempool data originate?",
        answer:
          "Block and mempool data come from mempool.space. Compatible queries can use Blockstream when the primary provider is unavailable.",
      },
      {
        question: "Is wallet or key material ever uploaded?",
        answer:
          "No. Browser labs operate on pasted scripts or public chain data. Never enter seeds or private keys into any web tool.",
      },
    ],
    relatedLinks: [
      { href: "/explorer/vitals", label: "Protocol Vitals" },
      { href: "/research", label: "Research Registries" },
      { href: "/blog", label: "Product updates" },
      { href: "https://github.com/leanlp/rawblock", label: "GitHub repository" },
    ],
  },
  fees: {
    h1: "Bitcoin Fee Market Intelligence & Confirmation Estimates",
    paragraphs: [
      "Bitcoin transaction fees are priced in satoshis per virtual byte (sat/vB) rather than a percentage of the amount sent. Miners prioritize transactions offering the highest feerate when assembling each candidate block under the 4 million weight-unit consensus limit.",
      "Raw Block tracks economy (about 60 minutes), standard (about 30 minutes), and express (next block) confirmation targets alongside a 24-hour confirmed feerate history so you can benchmark current congestion before broadcasting or bumping a transaction with RBF or CPFP.",
    ],
    faqs: [
      {
        question: "What does sat/vB mean in Bitcoin fee estimation?",
        answer:
          "sat/vB stands for satoshis per virtual byte, where 1 vByte equals 4 weight units. Because SegWit and Taproot witness data receive a 75% weight discount, modern address types pay less in total fees for the same sat/vB target.",
      },
      {
        question: "How do I choose between Economy, Standard, and Express fee tiers?",
        answer:
          "Use Express when you need inclusion in the next block, Standard for typical half-hour settlement, and Economy for non-urgent transfers or UTXO consolidation during low-congestion windows.",
      },
      {
        question: "Why can recommended Bitcoin fees change rapidly?",
        answer:
          "Sudden transaction bursts, slower inter-block mining intervals, or large batch payouts can fill the tip of the mempool quickly, pushing minimum next-block feerates higher until miners clear the backlog.",
      },
    ],
    relatedLinks: [
      { href: "/explorer/mempool", label: "Live Mempool Feed" },
      { href: "/explorer/vitals", label: "Protocol Vitals" },
      { href: "/explorer/blocks", label: "Block Ledger" },
      { href: "/explorer/decoder", label: "Transaction Decoder" },
    ],
  },
  vitals: {
    h1: "Bitcoin Mainnet Telemetry & Network Health Overview",
    paragraphs: [
      "Protocol Vitals aggregates core Bitcoin mainnet indicators—tip block height, estimated network hashrate in EH/s, live feerate tiers, and halving block countdown—in a single operational view backed by source-labeled public Bitcoin providers.",
      "Monitoring block cadence alongside fee pressure and hashrate helps operators, researchers, and developers spot difficulty epoch shifts, congestion regimes, and confirmation delays without maintaining a dedicated local node.",
    ],
    faqs: [
      {
        question: "How is Bitcoin network hashrate estimated?",
        answer:
          "Hashrate is not reported directly by miners; it is inferred from current proof-of-work difficulty and the observed rate of recently mined blocks over rolling time windows.",
      },
      {
        question: "How is the Bitcoin halving countdown calculated?",
        answer:
          "Bitcoin reduces the block subsidy by 50% every 210,000 blocks. Remaining days are estimated from the exact number of blocks left until the next halving height assuming an average 10-minute block interval.",
      },
      {
        question: "Where do Raw Block protocol vital readings come from?",
        answer:
          "Live telemetry is fetched through public Bitcoin data providers (mempool.space with Blockstream fallback) and falls back gracefully to last-known snapshots when upstream APIs are degraded.",
      },
    ],
    relatedLinks: [
      { href: "/explorer/fees", label: "Fee Market Intelligence" },
      { href: "/explorer/mempool", label: "Live Mempool Feed" },
      { href: "/explorer/miners", label: "Miner Forensics" },
      { href: "/analysis/utxo", label: "UTXO Set Analysis" },
    ],
  },
  graph: {
    h1: "Interactive Bitcoin Protocol Dependency Graph",
    paragraphs: [
      "The Raw Block protocol dependency map visualizes how Bitcoin primitives, consensus rules, cryptographic upgrades, security assumptions, and historical vulnerabilities connect across the stack.",
      "Switch between the guided foundations path and the full protocol map to inspect upstream dependencies, mitigation links, and attack surfaces, then open any node directly in the Bitcoin Academy for source-backed technical documentation.",
    ],
    faqs: [
      {
        question: "What node categories are included in the Bitcoin protocol map?",
        answer:
          "Nodes are grouped into eight technical lanes: primitives, consensus rules, mechanisms, protocol upgrades, attacks, vulnerabilities, security assumptions, and system properties.",
      },
      {
        question: "How do consensus links differ from policy links?",
        answer:
          "Consensus links reflect block and transaction validity rules enforced by every full node, whereas policy links describe relay and mempool defaults that individual nodes can configure without risking a chain split.",
      },
      {
        question: "Can I study each concept node in depth?",
        answer:
          "Yes. Selecting any node opens its relationships and links directly to the corresponding Academy lesson with live mainnet context and references.",
      },
    ],
    relatedLinks: [
      { href: "/academy", label: "Bitcoin Academy" },
      { href: "/paths/bitcoin-foundations", label: "Bitcoin Foundations Path" },
      { href: "/research/vulnerabilities", label: "Vulnerabilities Registry" },
      { href: "/research/attacks", label: "Attack Vectors Registry" },
    ],
  },
};

/** Spanish mirrors for localized and shared pages. */
const ES_PARTIAL: Partial<Record<SeoPageKey, SeoPageContent>> = {
  fees: {
    h1: "Inteligencia del Mercado de Comisiones de Bitcoin",
    paragraphs: [
      "Las comisiones de Bitcoin se expresan en satoshis por byte virtual (sat/vB) y no como porcentaje del monto enviado. Los mineros priorizan las transacciones con mayor tasa de comisión dentro del límite de consenso de 4 millones de unidades de peso por bloque.",
      "Raw Block monitorea objetivos de confirmación Económico (~60 min), Estándar (~30 min) y Exprés (próximo bloque) junto con el historial confirmado de 24 horas para evaluar congestión antes de enviar o acelerar con RBF o CPFP.",
    ],
    faqs: [
      {
        question: "¿Qué significa sat/vB en las comisiones de Bitcoin?",
        answer:
          "sat/vB significa satoshis por byte virtual (1 vByte = 4 unidades de peso). Las salidas SegWit y Taproot reciben descuento de testigo y pagan menos comisión total para el mismo objetivo de sat/vB.",
      },
      {
        question: "¿Cómo elegir entre Económico, Estándar y Exprés?",
        answer:
          "Usá Exprés para entrar en el próximo bloque, Estándar para confirmación habitual en ~30 minutos y Económico para envíos no urgentes o consolidación de UTXOs.",
      },
    ],
    relatedLinks: [
      { href: "/explorer/mempool", label: "Mempool en vivo" },
      { href: "/explorer/vitals", label: "Signos vitales del protocolo" },
      { href: "/explorer/blocks", label: "Registro de bloques" },
      { href: "/explorer/decoder", label: "Decodificador de transacciones" },
    ],
  },
  vitals: {
    h1: "Signos Vitales y Telemetría de la Red Bitcoin",
    paragraphs: [
      "Signos Vitales reúne la altura actual de bloque, la estimación de hashrate en EH/s, los niveles de comisión activos y la cuenta regresiva al próximo halving con trazabilidad de proveedor.",
      "Observar la cadencia de bloques junto a la presión de comisiones permite anticipar cambios de dificultad y episodios de congestión sin operar un nodo local.",
    ],
    faqs: [
      {
        question: "¿Cómo se estima el hashrate de Bitcoin?",
        answer:
          "Se infiere a partir de la dificultad actual de prueba de trabajo y el ritmo observado de bloques minados en ventanas recientes.",
      },
      {
        question: "¿Cómo se calcula la cuenta regresiva del halving?",
        answer:
          "El subsidio se reduce a la mitad cada 210.000 bloques; los días estimados se calculan a partir de los bloques restantes asumiendo 10 minutos por bloque en promedio.",
      },
    ],
    relatedLinks: [
      { href: "/explorer/fees", label: "Mercado de comisiones" },
      { href: "/explorer/mempool", label: "Mempool en vivo" },
      { href: "/explorer/miners", label: "Forense de mineros" },
      { href: "/analysis/utxo", label: "Análisis UTXO" },
    ],
  },
  graph: {
    h1: "Mapa Interactivo de Dependencias del Protocolo Bitcoin",
    paragraphs: [
      "El mapa de dependencias de Raw Block muestra cómo se conectan primitivas, reglas de consenso, mejoras criptográficas, supuestos de seguridad y vulnerabilidades históricas de Bitcoin.",
      "Alterná entre la ruta guiada de fundamentos y el mapa completo para inspeccionar relaciones de mitigación y superficies de ataque, y abrí cualquier nodo directamente en la Academia Bitcoin.",
    ],
    faqs: [
      {
        question: "¿Qué categorías de nodos incluye el mapa del protocolo?",
        answer:
          "Agrupa ocho carriles técnicos: primitivas, reglas de consenso, mecanismos, mejoras, ataques, vulnerabilidades, supuestos de seguridad y propiedades del sistema.",
      },
      {
        question: "¿En qué se diferencian las relaciones de consenso y las de política?",
        answer:
          "Las reglas de consenso definen la validez de bloques y transacciones en todos los nodos; las de política regulan el reenvío y la mempool local sin generar bifurcaciones de cadena.",
      },
    ],
    relatedLinks: [
      { href: "/es/academy", label: "Academia Bitcoin" },
      { href: "/es/paths/bitcoin-foundations", label: "Ruta Fundamentos de Bitcoin" },
      { href: "/es/research/vulnerabilities", label: "Registro de vulnerabilidades" },
      { href: "/es/research/attacks", label: "Vectores de ataque" },
    ],
  },
  academy: {
    h1: "Rutas de aprendizaje de la Academia Bitcoin",
    paragraphs: [
      "Nodos de concepto estructurados conectan bloques, transacciones, política de mempool, incentivos de minería y modelos de seguridad en recorridos guiados.",
      "Cada nodo enlaza módulos del explorador en vivo para relacionar la teoría con el comportamiento observable en mainnet.",
    ],
    faqs: [
      {
        question: "¿Hay contenido en español?",
        answer: "Sí. Visita /es/academy para nodos y rutas espejo donde existan traducciones.",
      },
      {
        question: "¿Cómo se verifican los nodos?",
        answer: "Los nodos incluyen marcas de verificación y referencias cruzadas a fuentes del protocolo.",
      },
    ],
    relatedLinks: [
      { href: "/es/paths/bitcoin-foundations", label: "Ruta Fundamentos de Bitcoin" },
      { href: "/es/research", label: "Investigación" },
      { href: "/lab/script", label: "Laboratorio Script" },
      { href: "/glossary", label: "Glosario" },
    ],
  },
};

export function getSeoPageContent(key: SeoPageKey, locale: "en" | "es" = "en"): SeoPageContent {
  if (locale === "es" && ES_PARTIAL[key]) {
    return ES_PARTIAL[key]!;
  }
  return EN[key];
}
