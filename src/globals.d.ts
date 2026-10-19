// Dichiarazioni globali per le funzioni esposte su window dai modali di login/registrazione
// e dalla modale categorie. Non importata: TS la tratta come file globale che si merge
// con lib.dom.Window, rendendola visibile sia nello script che nel markup (onclick inline).
interface Window {
  openLoginModal: () => void;
  closeLoginModal: () => void;
  openRegisterModal: () => void;
  closeRegisterModal: () => void;
  editCategory: (id: number) => void;
  openCategoryModal: () => void;
  closeCategoryModal: () => void;
}
