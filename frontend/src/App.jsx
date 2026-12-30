import './App.css'
import SearchPage from './components/search';
import Variable from './components/variable';
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { User } from './contexts/usercontext'
import Verify from './components/verify'
import Verified from './components/verified'
import VerifyFailed from './components/verify_failed'
import { Search } from './contexts/searchcontext';
import Header from './components/header'
import Footer from './components/footer'
import Body from './components/body'
import PasswordReset from './components/passwordreset'

function App() {

  return (
	  <BrowserRouter>
      <User>
        <Search>

          <div className="flex min-h-screen m-0 flex-col">
            <Header/> 

            <Body>
	            <Routes>
		            <Route path="/" exact={true} element={ <SearchPage/> } />
		            <Route path="/verified" exact={true} element={ <Verified/> } />
		            <Route path="/verify_failed" exact={true} element={ <VerifyFailed/> } />
		            <Route path="/variable/:id" element={ <Variable/> } />
                <Route path="/verify/:token" element={ <Verify/> } />
                <Route path="/reset/:token" element={ <PasswordReset/> } />
                <Route path="*" element={<p>Path not resolved</p>} />
	            </Routes>
            </Body>
            
            <Footer className="mh-[50px] mt-auto w-full bg-slate-500 dark:bg-slate-800 text-white p-4 z-50">
              <p>Code ©Stephen Ludin 2024 All rights reserved.  Data freely availble from <a href="https://nda.nih.gov/oai">NIH</a></p>
            </Footer>

          </div>
        </Search>
      </User>
	  </BrowserRouter>
  )
}

export default App
