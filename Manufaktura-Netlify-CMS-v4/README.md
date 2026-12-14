# Manufaktura Ortodoncji — GitHub e Netlify

Usare un ramo dedicato o un repository nuovo, mantenendo il sito attuale disponibile fino al collaudo. La cartella radice deve contenere netlify.toml, package.json, public/ e netlify/. Non caricare soltanto public/. Node 22.12+ e npm. Verifica locale con npm ci, npm run build e node test.mjs. Il test usa un archivio simulato, senza connessioni agli account reali.

## Attivazione

1. Nel progetto Netlify associato a manufakturaortodoncji.com controllare il repository collegato e il ramo di produzione. Creare un’anteprima del nuovo ramo senza modificare il DNS. Il build configurato in netlify.toml usa npm run build e pubblica public/.
2. Attivare Netlify Identity e scegliere Registration > Invite only. Usare il dominio corretto per i link delle email, mantenere la conferma email e disattivare eventuali provider esterni non necessari. Non serve un account ChatGPT. L'accesso CMS non concede permessi sul progetto Netlify o GitHub.
3. Da Identity invitare la persona che sarà amministratore principale. Copiare il suo ID utente Identity nella variabile GALLERY_OWNER_ID delle Functions e rifare il deploy. Usare l'ID del singolo account, mai una password. Aprire l'invito e scegliere la password. Per il passaggio a un nuovo amministratore, cambiare l'ID e rifare il deploy. L'amministratore principale non si può eliminare dal pannello.
4. Entrare in /access/ e poi in Utenti. Inserire un indirizzo email, scegliere il ruolo e premere Invita o abilita. Gli utenti nuovi ricevono il link di attivazione, gli account già confermati vengono abilitati subito. Per ogni persona si può cambiare ruolo con Salva ruolo o usare Revoca accesso. La revoca rimuove l'autorizzazione CMS alla prossima richiesta, senza cancellare l'account Identity. Per un invito scaduto usare Identity per reinviarlo. I precedenti permessi della lista V3 non vengono importati. Riabilitare solo le persone desiderate. I permessi sono associati sia all'ID che all'email. Se cambia email revocare la vecchia voce e abilitare la nuova.
   - Solo caricamento foto pubblica direttamente nella galleria.
   - Gestione galleria aggiunge rimozione, riordino e aspetto.
   - Redattore aggiunge testi, servizi, ripristino versioni e social configurati.
   - Solo l'amministratore può gestire utenti e ruoli.
5. Con un secondo account provare prima il rifiuto, poi l’accesso autorizzato. Pubblicare una foto di prova priva di dati personali. Verificare /gallery/ e / nelle tre lingue. Le foto compaiono solo nella galleria. La homepage mantiene lo sfondo fisso. La galleria verifica le novità ogni 30 secondi quando è visibile e la foto non è ingrandita. Rimuovere la prova e verificare la revoca dell’accesso.
6. Verificare il contesto di produzione e il dominio prima di unire il ramo. Netlify Blobs usa lo store manufaktura-gallery. Le foto e gli utenti di altri servizi non vengono importati. Isolare i test su un progetto separato se non si desidera condividere lo store fra deploy dello stesso sito. Il piano Netlify determina disponibilità e costi.
7. Le opzioni social sono disattivate senza le variabili INSTAGRAM_WEBHOOK e TIKTOK_WEBHOOK. Richiedono automazioni esterne autorizzate. Nessuna chiave nel codice.

Documentazione https://docs.netlify.com/manage/security/secure-access-to-sites/identity/get-started/ e https://docs.netlify.com/build/data-and-storage/netlify-blobs/

## Panel pracowni — instrukcja dla zespołu

1. Otwórz zaproszenie z wiadomości e-mail, ustaw hasło i zaloguj się na /access/. Administrator w sekcji Użytkownicy podaje adres e-mail, wybiera poziom dostępu i klika Zaproś lub przyznaj dostęp. Zapisz rolę zmienia uprawnienia, a Odbierz dostęp blokuje dostęp do panelu. Widoczne funkcje zależą od roli.
2. Wybierz Edytuj stronę i język. Kliknij zaznaczony tekst w podglądzie lub rozwiń odpowiednią sekcję formularza. Zmiany zobaczysz od razu w podglądzie. Kliknij Opublikuj zmiany. Każdy język zapisujesz osobno, również dane kontaktowe. Nie ma automatycznego tłumaczenia.
3. W Oferta i usługi dodaj lub usuń pozycję. Wybierz kategorię, wpisz nazwę i opis. Opublikuj i sprawdź wynik w wyszukiwarce oferty.
4. W Galeria i social media wybierz zdjęcia i dodaj wspólny opis. Publikuj tylko materiały, do których masz prawa, bez danych pacjentów. Kanały niepołączone pozostają wyłączone. Sprawdź wynik dla każdego zdjęcia.
5. Przy dodanych zdjęciach użyj Wcześniej lub Później. Kolejność zapisuje się natychmiast. Usunięcie pliku jest trwałe, nie usuwa postów w serwisach społecznościowych.
6. Historia zawiera 10 poprzednich wersji tekstów, usług i kolejności zdjęć. Przywrócenie zmienia wszystkie języki jednocześnie. Nie przywraca dostępu użytkowników ani usuniętych zdjęć.

## Lingua e foto

Il selettore in alto cambia insieme pannello, anteprima e collegamenti. Le bozze separate restano in memoria finché il pannello è aperto. Pubblica ogni lingua prima di chiuderlo. Le traduzioni dei testi e delle didascalie non sono automatiche.

Per aggiungere foto apri Galleria e social, scegli JPEG, PNG o WebP, controlla le anteprime, conferma i diritti e premi Pubblica in galleria. Per rimuoverle scegli Elimina dalla galleria e conferma. La foto iniziale Cosmo viene esclusa dal sito e rimane nei sorgenti. I caricamenti eliminati vengono rimossi dall’archivio. I post social già pubblicati vanno gestiti separatamente.

## Language and photos

The selector changes the dashboard, preview and navigation together. Publish each language separately before closing the panel. In Gallery and social media, select photos, confirm your rights and publish. Use Remove from gallery to remove a photo. The homepage background stays fixed.

## Język i zdjęcia

Jeden wybór zmienia język panelu, podglądu i odnośników. Przed zamknięciem panelu opublikuj zmiany w każdym języku osobno. Aby usunąć zdjęcie, wybierz Usuń z galerii i potwierdź. Zdjęcie Kosmos zniknie z galerii, ale pozostanie w plikach projektu. Tło strony głównej się nie zmieni.

## Personalizza galleria / Dostosuj galerię

IT — Nel pannello apri «Personalizza galleria». Scegli le colonne per computer e smartphone, il formato delle miniature e la distanza. Controlla entrambe le anteprime e premi «Pubblica layout galleria». La scelta vale per tutte le lingue. Le fotografie originali e lo sfondo della home restano invariati.

PL — W panelu otwórz „Dostosuj galerię”. Wybierz liczbę kolumn na komputerze i telefonie, format miniatur oraz odstępy. Sprawdź oba podglądy i kliknij „Opublikuj wygląd galerii”. Zmiana dotyczy wszystkich wersji językowych. Oryginały zdjęć i tło strony głównej pozostają bez zmian.

EN — Open “Customize gallery”, choose desktop and mobile columns, thumbnail format and spacing. Check both previews and select “Publish gallery layout”. The layout applies to all languages. Original photos and the homepage background are unaffected.
