import FooterBottomSiMandalika from "./FooterBottom";

export default function Footer() {
    return (
        <footer className="relative z-10 bg-gray-900/20 dark:bg-[#0b121c] text-slate-800 dark:text-slate-200 transition-colors">
            <div className="h-1 w-full bpom-gradient-flow" />
            <div className="py-8 px-12">
                <h2 className="text-center text-xl font-bold mb-3 dark:text-slate-100">Links</h2>
                <ul className="grid grid-cols-3 gap-4 text-center [&>li]:underline text-sm [&>li>a]:hover:text-emerald-600 dark:[&>li>a]:hover:text-emerald-400 [&>li>a]:transition-colors">
                    <li><a href="https://siasn.pom.go.id/">SIASN</a></li>
                    <li><a href="https://srikandi.arsip.go.id/">SRIKANDI</a></li>
                    <li><a href="https://mail.pom.go.id/">EMAIL POM</a></li>
                    <li><a href="https://sipt.pom.go.id/">SIPT</a></li>
                    <li><a href="https://sakti.kemenkeu.go.id/">SAKTI</a></li>
                </ul>
            </div>
            <FooterBottomSiMandalika />
        </footer>
    )
}