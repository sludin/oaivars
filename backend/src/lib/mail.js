import nodemailer from 'nodemailer'
import { infoLogger as info } from './logger.js'

const sendmail = ( subject, html, text, email ) =>
  {
    let transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: true,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });


    
    //  let info = await transporter.sendMail({
    // Not caught, a mail server that doesn't answer would stop the whole program.
    transporter.sendMail({
      from: '"Oaivars - No Reply" <' + process.env.SMTP_USER + '>',
      to: email,
      subject: subject,
      text: text,
      html: html
    }).catch( error => info( `Mail not sent: ${error}`, 'ERROR' ) );
    
    
    
    
  }

export default sendmail
