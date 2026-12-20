export default function PageTitle({ title, sub, children }) {
    return (
        <header className="page-head">
            <div>
                <h1 className="page-title">{title}</h1>
                {sub && <p className="page-subtitle">{sub}</p>}
            </div>
            {children}
        </header>
    );
}
