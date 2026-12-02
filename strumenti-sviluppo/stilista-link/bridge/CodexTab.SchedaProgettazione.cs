using System;
using System.Reflection;
using System.Windows.Forms;
using GmiGUI.Interfaces;

namespace StilistaHostSkeleton
{
    /// <summary>
    /// La scheda Progettazione (2026-11-18). In Stilista la barra coi pulsanti «riempimento» e «lineare»
    /// (AlphaPreviewWindow.ucRBPunch) è una sola per processo: sta in tabPunch.SharedTab, e Stilista la monta nel
    /// pannello del documento solo quando si apre la scheda Progettazione (tabPunch.Activate), e la stacca quando si
    /// passa a un'altra (Deactivate). Con un'altra scheda aperta il pulsante non si trova fra le finestre, e
    /// /oggetti rifiutava ogni riempimento. Qui si apre la scheda come fa il comando «Progettazione» di Stilista
    /// (cmdProgettazione: RibbonControl.SelectRT(tabPunch.SharedTab)), e poi si cerca di nuovo la barra.
    /// </summary>
    public sealed partial class CodexTab
    {
        /// <summary>Apre la scheda Progettazione e rende la barra coi pulsanti, o null col motivo.</summary>
        private object ApriSchedaProgettazione(string logPrefix, out string motivo)
        {
            motivo = null;
            var tipo = TrovaTipo("AlphaPreviewWindow", "AlphaPreviewWindow.tabPunch");
            var scheda = tipo?.GetProperty(
                "SharedTab",
                BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Static)?.GetValue(null, null) as IS3Tab;
            if (scheda == null)
            {
                ProbeLog.Write(logPrefix + ".Progettazione: tabPunch.SharedTab " + (tipo == null ? "<tipo mancante>" : "<null>"));
                motivo = "la scheda Progettazione di Stilista non c'è in questa finestra";
                return null;
            }

            var container = _stilista?.ActiveEmbroideryContainer as IEmbroideryContainer;
            var finestra = container?.CurrentMainWindow ?? _stilista;
            var barra = finestra?.RibbonControl;
            if (barra == null)
            {
                ProbeLog.Write(logPrefix + ".Progettazione: RibbonControl <null>");
                motivo = "la scheda Progettazione non è aperta e la barra delle schede di Stilista non si trova";
                return null;
            }

            barra.SelectRT(scheda);
            ProbeLog.Write(logPrefix + ".Progettazione: SelectRT(tabPunch.SharedTab)");
            var trovata = FindHostNewObjectRibbon();
            if (trovata == null)
            {
                var staccata = GetReadableMemberValue(scheda, "ribbonBarNewObject") as Control;
                ProbeLog.Write(logPrefix + ".Progettazione: barra ancora staccata, padre " +
                               (staccata?.Parent?.GetType().FullName ?? "<nessuno>"));
                motivo = "ho aperto la scheda Progettazione, ma la barra coi pulsanti non è comparsa nel documento";
                return null;
            }
            ProbeLog.Write(logPrefix + ".Progettazione: barra montata");
            return trovata;
        }

        private static Type TrovaTipo(string assembly, string nome)
        {
            foreach (var a in AppDomain.CurrentDomain.GetAssemblies())
            {
                if (string.Equals(a.GetName().Name, assembly, StringComparison.OrdinalIgnoreCase))
                {
                    var t = a.GetType(nome, false);
                    if (t != null)
                    {
                        return t;
                    }
                }
            }
            return null;
        }
    }
}
